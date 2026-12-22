import { randomUUID } from 'node:crypto';
import { cache } from 'react';
import { revalidateTag } from 'next/cache';
import { getDb, type Row } from '@/lib/db/mysql';
import { readJsonStore, writeJsonStore } from '@/lib/db/json-store';
import type { About, CollectionMap, CollectionName, HeroProfile } from '../types';
import { removeUploadIfUnused } from '@/lib/uploads';

const parseJson = <T>(value: unknown, fallback: T): T => {
  if (!value) return fallback;
  if (typeof value === 'object') return value as T;

  try {
    return JSON.parse(String(value)) as T;
  } catch {
    return fallback;
  }
};

interface Definition<K extends CollectionName> {
  table: string;
  columns: string[];
  toValues: (item: CollectionMap[K] & { id: string }) => unknown[];
  fromRow: (row: Row) => CollectionMap[K];
}

const timeline = (row: Row) => ({
  id: row.id as string,
  when: row.when_text as string,
  title: row.title as string,
  org: row.org_name as string,
  note: (row.note as string) || '',
  published: !!row.published,
});

const timelineValues = (item: CollectionMap['experience']) => [
  item.id,
  item.when,
  item.title,
  item.org,
  item.note,
  item.published ? 1 : 0,
];

const timelineColumns = ['id', 'when_text', 'title', 'org_name', 'note', 'published'];

const definitions: { [K in CollectionName]: Definition<K> } = {
  stack: {
    table: 'stack',
    columns: ['id', 'name', 'side', 'items'],
    toValues: (i) => [i.id, i.name, i.side, JSON.stringify(i.items)],
    fromRow: (row) => ({
      id: row.id,
      name: row.name,
      side: row.side === 'front' ? 'front' : 'back',
      items: parseJson<string[]>(row.items, []),
    }),
  },

  experience: {
    table: 'experience',
    columns: timelineColumns,
    toValues: timelineValues,
    fromRow: timeline,
  },

  education: {
    table: 'education',
    columns: timelineColumns,
    toValues: timelineValues,
    fromRow: timeline,
  },

  achievements: {
    table: 'certifications',
    columns: ['id', 'title', 'issuer', 'earned_date', 'year', 'description', 'certificate_image', 'certificate_url', 'is_published', 'published'],
    toValues: (i) => {
      const year = i.when.match(/\b\d{4}\b/)?.[0] || '';
      return [i.id, i.title, i.issuer, i.when, year, i.description, i.image, i.url, i.published ? 1 : 0, i.published ? 1 : 0];
    },
    fromRow: (row) => ({
      id: row.id,
      title: row.title,
      issuer: row.issuer || '',
      when: row.earned_date || row.year || '',
      description: row.description || '',
      image: row.certificate_image || '',
      url: row.certificate_url || '',
      published: !!row.published,
    }),
  },
};

// READ COLLECTION

export async function readCollection<K extends CollectionName>(
  name: K,
  options: { publishedOnly?: boolean } = {},
): Promise<CollectionMap[K][]> {
  const db = await getDb();

  let items: CollectionMap[K][];

  if (db.kind === 'mysql') {
    const def = definitions[name] as unknown as Definition<K>;
    const [columns] = await db.pool.query<Row[]>(`SHOW COLUMNS FROM ${def.table}`);
    const hasCreatedAt = columns.some((column) => column.Field === 'created_at');
    const ordering = hasCreatedAt ? 'created_at DESC, id ASC' : 'id ASC';
    const [rows] = await db.pool.query<Row[]>(
      `SELECT * FROM ${def.table} ORDER BY ${ordering}`,
    );

    items = rows.map(def.fromRow);
  } else {
    const stored = (await readJsonStore())[name] as unknown as Partial<
      CollectionMap[K]
    >[];

    items = (stored || []).map(
      (item, index) =>
        ({
          published: true,
          ...item,
          id: item.id || `${name}-${index}`,
        }) as unknown as CollectionMap[K],
    );
  }

  if (options.publishedOnly && name !== 'stack') {
    items = items.filter((item) => (item as { published?: boolean }).published !== false);
  }

  return items;
}

// REPLACE COLLECTION

/** Synchronizes a collection transactionally while preserving columns owned by older schema versions. */

export async function replaceCollection<K extends CollectionName>(
  name: K,
  items: (Omit<CollectionMap[K], 'id'> & { id?: string })[],
): Promise<CollectionMap[K][]> {
  const previousUploads = name === 'achievements'
    ? (await readCollection('achievements')).flatMap((achievement) => [achievement.image, achievement.url]).filter(Boolean)
    : [];
  const withIds = items.map((item) => ({
    ...item,
    id: item.id || randomUUID(),
  })) as unknown as (CollectionMap[K] & {
    id: string;
  })[];

  const db = await getDb();

  if (db.kind === 'mysql') {
    const def = definitions[name] as unknown as Definition<K>;

    const connection = await db.pool.getConnection();

    try {
      await connection.beginTransaction();
      const [columns] = await connection.query<Row[]>(`SHOW COLUMNS FROM ${def.table}`);
      const hasCreatedAt = columns.some((column) => column.Field === 'created_at');

      const ids = withIds.map((item) => item.id);
      if (ids.length) {
        await connection.query(
          `DELETE FROM ${def.table} WHERE id NOT IN (${ids.map(() => '?').join(', ')})`,
          ids,
        );
      } else {
        await connection.query(`DELETE FROM ${def.table}`);
      }

      for (const [index, item] of withIds.entries()) {
        const mutableColumns = def.columns.filter((column) => column !== 'id');
        const insertColumns = hasCreatedAt ? [...def.columns, 'created_at'] : def.columns;
        const values = hasCreatedAt ? [...def.toValues(item), index] : def.toValues(item);
        const createdAtValue = hasCreatedAt ? ', DATE_SUB(NOW(), INTERVAL ? SECOND)' : '';
        const updateColumns = hasCreatedAt ? [...mutableColumns, 'created_at'] : mutableColumns;
        await connection.query(
          `INSERT INTO ${def.table} (${insertColumns.join(', ')})
           VALUES (${def.columns.map(() => '?').join(', ')}${createdAtValue})
           ON DUPLICATE KEY UPDATE ${updateColumns.map((column) => `${column} = VALUES(${column})`).join(', ')}`,
          values,
        );
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } else {
    const store = await readJsonStore();

    (store as unknown as Record<string, unknown>)[name] = withIds;

    await writeJsonStore(store);
  }

  revalidateTag('portfolio-content');

  if (name === 'achievements') {
    const retainedUploads = new Set(
      (withIds as unknown as CollectionMap['achievements'][]).flatMap((achievement) => [achievement.image, achievement.url]),
    );
    for (const upload of previousUploads) {
      if (!retainedUploads.has(upload)) await removeUploadIfUnused(upload);
    }
  }

  return withIds;
}

// ABOUT SECTION

const emptyAbout: About = {
  title: 'About me',
  description: '',
  additionalDescription: '',
  highlights: [],
};

export async function readAbout(): Promise<About> {
  const db = await getDb();

  if (db.kind === 'mysql') {
    const [rows] = await db.pool.query<Row[]>('SELECT * FROM about LIMIT 1');

    const row = rows[0];

    return row
      ? {
          id: row.id,
          title: row.title,
          description: row.description,
          additionalDescription: row.additional_description || '',
          highlights: parseJson<string[]>(row.highlights, []),
        }
      : emptyAbout;
  }

  const about = (await readJsonStore()).about;

  return about && !Array.isArray(about) ? { ...emptyAbout, ...about } : emptyAbout;
}

// SAVE ABOUT

export async function saveAbout(content: About): Promise<About> {
  const about = {
    ...content,
    id: content.id || randomUUID(),
  };

  const db = await getDb();

  if (db.kind === 'mysql') {
    const [existing] = await db.pool.query<Row[]>('SELECT id FROM about LIMIT 1');

    if (!existing.length) {
      await db.pool.query(
        `INSERT INTO about
         (id, title, description, additional_description, highlights)
         VALUES (?, ?, ?, ?, ?)`,
        [
          about.id,
          about.title,
          about.description,
          about.additionalDescription,
          JSON.stringify(about.highlights),
        ],
      );
    } else {
      await db.pool.query(
        `UPDATE about
         SET title = ?, description = ?,
         additional_description = ?, highlights = ?
         WHERE id = ?`,
        [
          about.title,
          about.description,
          about.additionalDescription,
          JSON.stringify(about.highlights),
          existing[0].id,
        ],
      );
    }

    revalidateTag('portfolio-content');
    return about;
  }

  const store = await readJsonStore();

  store.about = about;

  await writeJsonStore(store);
  revalidateTag('portfolio-content');

  return about;
}

// CV URL

export async function readCvUrl(): Promise<string> {
  const db = await getDb();

  if (db.kind === 'mysql') {
    const [rows] = await db.pool.query<Row[]>(
      'SELECT setting_value FROM site_settings WHERE setting_key = ? LIMIT 1',
      ['cv_url'],
    );

    return rows.length ? String(rows[0].setting_value || '') : '';
  }

  return String((await readJsonStore()).siteSettings?.cvUrl || '');
}

export async function saveCvUrl(cvUrl: string): Promise<void> {
  const db = await getDb();

  if (db.kind === 'mysql') {
    if (!cvUrl) {
      await db.pool.query('DELETE FROM site_settings WHERE setting_key = ?', ['cv_url']);
      revalidateTag('portfolio-content');
      return;
    }

    await db.pool.query(
      `INSERT INTO site_settings (setting_key, setting_value)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      ['cv_url', cvUrl],
    );

    revalidateTag('portfolio-content');
    return;
  }

  const store = await readJsonStore();

  store.siteSettings = {
    ...store.siteSettings,
    cvUrl,
  };

  await writeJsonStore(store);
  revalidateTag('portfolio-content');
}

export const emptyHeroProfile: HeroProfile = {
  name: '',
  role: '',
  specialization: '',
  location: '',
  nameColor: '#ffffff',
  roleColor: '#d9b3c9',
  github: '',
  linkedin: '',
  instagram: '',
  email: '',
  imageUrl: '',
};

export const readHeroProfile = cache(async (): Promise<HeroProfile> => {
  const db = await getDb();

  if (db.kind === 'mysql') {
    const [rows] = await db.pool.query<Row[]>(
      `SELECT name, role, specialization, location, name_color, role_color,
       github, linkedin, instagram, email, image_url
       FROM profile LIMIT 1`,
    );
    const row = rows[0];
    return row
      ? {
          name: String(row.name || ''),
          role: String(row.role || ''),
          specialization: String(row.specialization || ''),
          location: String(row.location || ''),
          nameColor: String(row.name_color || '#ffffff'),
          roleColor: String(row.role_color || '#d9b3c9'),
          github: String(row.github || ''),
          linkedin: String(row.linkedin || ''),
          instagram: String(row.instagram || ''),
          email: String(row.email || ''),
          imageUrl: String(row.image_url || ''),
        }
      : { ...emptyHeroProfile };
  }

  const storedProfile = (await readJsonStore()).heroProfile;
  if (!storedProfile) return { ...emptyHeroProfile };

  const profileWithoutIntro = { ...storedProfile };
  Reflect.deleteProperty(profileWithoutIntro, 'intro');
  return { ...emptyHeroProfile, ...profileWithoutIntro };
});

export async function saveHeroProfile(profile: HeroProfile): Promise<HeroProfile> {
  const saved = { ...emptyHeroProfile, ...profile };
  const previousImage = (await readHeroProfile()).imageUrl;
  const db = await getDb();

  if (db.kind === 'mysql') {
    const [existing] = await db.pool.query<Row[]>('SELECT id FROM profile LIMIT 1');
    if (!existing.length) {
      await db.pool.query(
        `INSERT INTO profile
         (id, name, role, specialization, location, intro, name_color, role_color, github, linkedin, instagram, email, image_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          randomUUID(),
          saved.name,
          saved.role,
          saved.specialization,
          saved.location,
          '',
          saved.nameColor,
          saved.roleColor,
          saved.github,
          saved.linkedin,
          saved.instagram,
          saved.email,
          saved.imageUrl,
        ],
      );
    } else {
      await db.pool.query(
        `UPDATE profile
         SET name = ?, role = ?, specialization = ?, location = ?, name_color = ?, role_color = ?,
         github = ?, linkedin = ?, instagram = ?, email = ?, image_url = ?
         WHERE id = ?`,
        [
          saved.name,
          saved.role,
          saved.specialization,
          saved.location,
          saved.nameColor,
          saved.roleColor,
          saved.github,
          saved.linkedin,
          saved.instagram,
          saved.email,
          saved.imageUrl,
          existing[0].id,
        ],
      );
    }
  } else {
    const store = await readJsonStore();
    store.heroProfile = saved;
    await writeJsonStore(store);
  }

  revalidateTag('portfolio-content');

  if (previousImage && previousImage !== saved.imageUrl) await removeUploadIfUnused(previousImage);

  return saved;
}
