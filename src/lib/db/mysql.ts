import mysql, { type Pool, type RowDataPacket } from 'mysql2/promise';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { isMysqlConfigured } from '@/lib/env';
import { isCloudflareWorkers, workersPoolOptions, workersRequestKey } from '@/lib/db/workers';
import { slugify } from '@/lib/utils';

export type Row = RowDataPacket;
export type Db = { kind: 'mysql'; pool: Pool } | { kind: 'json' };

const globalForDb = globalThis as unknown as { __db?: Promise<Db> };

/** Workers sockets belong to the request that opened them, so pools are shared per request only. */
const workersDbs = new WeakMap<object, Promise<Db>>();

function getWorkersDb(): Promise<Db> {
  const request = workersRequestKey();
  const existing = request && workersDbs.get(request);
  if (existing) return existing;
  const db = initDb();
  if (request) workersDbs.set(request, db);
  return db;
}

export function getDb(): Promise<Db> {
  if (isCloudflareWorkers()) return getWorkersDb();
  globalForDb.__db ??= initDb().catch((error) => {
    globalForDb.__db = undefined;
    throw error;
  });
  return globalForDb.__db;
}

async function initDb(): Promise<Db> {
  if (!isMysqlConfigured()) {
    throw new Error(
      'Complete MySQL configuration is required. Set DB_HOST, DB_PORT, DB_NAME, DB_USER, and DB_PASSWORD.',
    );
  }
  if (process.env.DB_NAME !== 'yamuna_portfolio') {
    throw new Error('DB_NAME must be yamuna_portfolio.');
  }

  // const pool = mysql.createPool({
  //   host: process.env.DB_HOST,
  //   port: Number(process.env.DB_PORT || 3306),
  //   user: process.env.DB_USER,
  //   password: process.env.DB_PASSWORD || '',
  //   database: process.env.DB_NAME,
  //   charset: 'utf8mb4',
  //   connectionLimit: 10,
  //   waitForConnections: true,
  // });

  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
    ssl: {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: false,
    },
    charset: 'utf8mb4',
    connectionLimit: 10,
    waitForConnections: true,
    ...(isCloudflareWorkers() &&
      workersPoolOptions(process.env.DB_HOST || '', Number(process.env.DB_PORT || 3306))),
  });

  // Schema setup stays with the Node.js deployment: repeating it for every Workers request would
  // add dozens of queries and writes to each page view.
  if (isCloudflareWorkers()) return { kind: 'mysql', pool };

  try {
    await pool.query('SELECT 1');
    await ensureSchema(pool);
  } catch (error) {
    await pool.end();
    throw new Error(
      `Could not connect to configured MySQL database: ${error instanceof Error ? error.message : error}`,
    );
  }
  return { kind: 'mysql', pool };
}

const TIMESTAMPS = `created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`;
const table = (name: string, body: string) =>
  `CREATE TABLE IF NOT EXISTS ${name} (${body}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`;

async function ensureSchema(pool: Pool) {
  const schema = [
    table(
      'users',
      `id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, name VARCHAR(120) NOT NULL,
      email VARCHAR(180) NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(30) NOT NULL DEFAULT 'admin', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id)`,
    ),
    table(
      'projects',
      `id CHAR(36) NOT NULL, title VARCHAR(200) NOT NULL, slug VARCHAR(220) NOT NULL,
      description TEXT NOT NULL, image VARCHAR(255) DEFAULT '', image_2 VARCHAR(255) NOT NULL DEFAULT '',
      image_3 VARCHAR(255) NOT NULL DEFAULT '', image_4 VARCHAR(255) NOT NULL DEFAULT '',
      technologies JSON NOT NULL,
      project_url VARCHAR(255) DEFAULT '', github_url VARCHAR(255) DEFAULT '',
      is_published TINYINT(1) NOT NULL DEFAULT 0, ${TIMESTAMPS},
      PRIMARY KEY (id), UNIQUE KEY uq_projects_slug (slug),
      KEY idx_projects_published_created (is_published, created_at)`,
    ),
    table(
      'about',
      `id CHAR(36) NOT NULL, title VARCHAR(200) NOT NULL, description TEXT NOT NULL,
      additional_description TEXT, highlights JSON NOT NULL, ${TIMESTAMPS}, PRIMARY KEY (id)`,
    ),
    table(
      'profile',
      `id CHAR(36) NOT NULL, name VARCHAR(200) NOT NULL DEFAULT '',
      role VARCHAR(200) NOT NULL DEFAULT '', specialization VARCHAR(200) NOT NULL DEFAULT '',
      location VARCHAR(200) NOT NULL DEFAULT '', intro TEXT NOT NULL,
      name_color CHAR(7) NOT NULL DEFAULT '#ffffff', role_color CHAR(7) NOT NULL DEFAULT '#d9b3c9',
      github VARCHAR(255) NOT NULL DEFAULT '', linkedin VARCHAR(255) NOT NULL DEFAULT '',
      instagram VARCHAR(255) NOT NULL DEFAULT '', email VARCHAR(255) NOT NULL DEFAULT '',
      image_url VARCHAR(255) NOT NULL DEFAULT '', ${TIMESTAMPS}, PRIMARY KEY (id)`,
    ),
    table(
      'stack',
      `id CHAR(36) NOT NULL, name VARCHAR(120) NOT NULL, side VARCHAR(20) NOT NULL,
      items JSON NOT NULL, ${TIMESTAMPS}, PRIMARY KEY (id)`,
    ),
    ...['experience', 'education'].map((name) =>
      table(
        name,
        `id CHAR(36) NOT NULL, when_text VARCHAR(120) NOT NULL, title VARCHAR(200) NOT NULL,
      org_name VARCHAR(200) NOT NULL, note TEXT, published TINYINT(1) NOT NULL DEFAULT 1,
      ${TIMESTAMPS}, PRIMARY KEY (id)`,
      ),
    ),
    table(
      'certifications',
      `id CHAR(36) NOT NULL, title VARCHAR(200) NOT NULL, issuer VARCHAR(200) DEFAULT '',
      earned_date VARCHAR(80) DEFAULT '', year VARCHAR(20) NOT NULL DEFAULT '', description TEXT,
      certificate_image VARCHAR(500) NOT NULL DEFAULT '', certificate_url VARCHAR(500) NOT NULL DEFAULT '',
      is_published TINYINT(1) NOT NULL DEFAULT 1, published TINYINT(1) NOT NULL DEFAULT 1,
      ${TIMESTAMPS}, PRIMARY KEY (id)`,
    ),
    table(
      'contact_messages',
      `id CHAR(36) NOT NULL, name VARCHAR(120) NOT NULL, email VARCHAR(180) NOT NULL,
      subject VARCHAR(200) NOT NULL, message TEXT NOT NULL, is_read TINYINT(1) NOT NULL DEFAULT 0,
      notification_status VARCHAR(24) NOT NULL DEFAULT 'pending', notification_error VARCHAR(500) NULL,
      submission_id CHAR(36) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (id)`,
    ),
    table(
      'site_settings',
      `setting_key VARCHAR(100) NOT NULL, setting_value TEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (setting_key)`,
    ),
    table(
      'portfolio_images',
      `id CHAR(36) NOT NULL, filename VARCHAR(255) NOT NULL, mime_type VARCHAR(40) NOT NULL,
      byte_size INT UNSIGNED NOT NULL, chunk_count SMALLINT UNSIGNED NOT NULL,
      is_complete TINYINT(1) NOT NULL DEFAULT 0, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id), KEY idx_portfolio_images_pending (is_complete, created_at)`,
    ),
    // Image bytes live apart from their details, in pieces that fit TiDB's 6 MB row limit.
    table(
      'portfolio_image_chunks',
      `image_id CHAR(36) NOT NULL, chunk_index SMALLINT UNSIGNED NOT NULL, data MEDIUMBLOB NOT NULL,
      PRIMARY KEY (image_id, chunk_index)`,
    ),
  ];
  for (const sql of schema) await pool.query(sql);

  const [messageColumns] = await pool.query<Row[]>('SHOW COLUMNS FROM contact_messages');
  const messageColumnNames = new Set(
    messageColumns.map((column) => column.Field as string),
  );
  if (!messageColumnNames.has('notification_status')) {
    await pool.query(
      "ALTER TABLE contact_messages ADD COLUMN notification_status VARCHAR(24) NOT NULL DEFAULT 'pending'",
    );
  }
  if (!messageColumnNames.has('notification_error')) {
    await pool.query(
      'ALTER TABLE contact_messages ADD COLUMN notification_error VARCHAR(500) NULL',
    );
  }
  if (!messageColumnNames.has('submission_id')) {
    await pool.query(
      'ALTER TABLE contact_messages ADD COLUMN submission_id CHAR(36) NULL',
    );
  }
  const [messageIndexes] = await pool.query<Row[]>('SHOW INDEX FROM contact_messages');
  if (
    !messageIndexes.some((index) => index.Key_name === 'uq_contact_messages_submission')
  ) {
    await pool.query(
      'ALTER TABLE contact_messages ADD UNIQUE KEY uq_contact_messages_submission (submission_id)',
    );
  }

  const [profileColumns] = await pool.query<Row[]>('SHOW COLUMNS FROM profile');
  const profileFields = new Set(profileColumns.map((column) => column.Field as string));
  if (!profileFields.has('name_color')) {
    await pool.query(
      "ALTER TABLE profile ADD COLUMN name_color CHAR(7) NOT NULL DEFAULT '#ffffff'",
    );
  }
  if (!profileFields.has('role_color')) {
    await pool.query(
      "ALTER TABLE profile ADD COLUMN role_color CHAR(7) NOT NULL DEFAULT '#d9b3c9'",
    );
  }
  await migrateContentTables(pool);
  await migrateProjects(pool);
  await seedInitialPortfolioData(pool);
}

async function migrateContentTables(pool: Pool) {
  for (const tableName of [
    'about',
    'stack',
    'experience',
    'education',
    'certifications',
    'contact_messages',
    'profile',
  ]) {
    const [columns] = await pool.query<Row[]>(`SHOW COLUMNS FROM ${tableName}`);
    const idColumn = columns.find((column) => column.Field === 'id');
    if (idColumn && /^(int|bigint|tinyint)\b/i.test(String(idColumn.Type))) {
      await pool.query(`ALTER TABLE ${tableName} MODIFY id CHAR(36) NOT NULL`);
    }
  }

  const migrations: Record<string, Record<string, string>> = {
    about: {
      description: 'TEXT NULL',
      additional_description: 'TEXT NULL',
      highlights: 'JSON NULL',
    },
    experience: {
      when_text: "VARCHAR(120) NOT NULL DEFAULT ''",
      title: "VARCHAR(200) NOT NULL DEFAULT ''",
      org_name: "VARCHAR(200) NOT NULL DEFAULT ''",
      note: 'TEXT NULL',
      published: 'TINYINT(1) NOT NULL DEFAULT 1',
    },
    education: {
      when_text: "VARCHAR(120) NOT NULL DEFAULT ''",
      title: "VARCHAR(200) NOT NULL DEFAULT ''",
      org_name: "VARCHAR(200) NOT NULL DEFAULT ''",
      note: 'TEXT NULL',
      published: 'TINYINT(1) NOT NULL DEFAULT 1',
    },
    certifications: {
      earned_date: "VARCHAR(80) NOT NULL DEFAULT ''",
      year: "VARCHAR(20) NOT NULL DEFAULT ''",
      certificate_image: "VARCHAR(500) NOT NULL DEFAULT ''",
      certificate_url: "VARCHAR(500) NOT NULL DEFAULT ''",
      is_published: 'TINYINT(1) NOT NULL DEFAULT 1',
      published: 'TINYINT(1) NOT NULL DEFAULT 1',
    },
    contact_messages: {
      created_at: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP',
    },
  };

  for (const [tableName, columns] of Object.entries(migrations)) {
    const [existing] = await pool.query<Row[]>(`SHOW COLUMNS FROM ${tableName}`);
    const names = new Set(existing.map((column) => column.Field as string));
    for (const [columnName, definition] of Object.entries(columns)) {
      if (!names.has(columnName)) {
        await pool.query(
          `ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`,
        );
      }
    }
  }

  for (const tableName of ['experience', 'education']) {
    const [columns] = await pool.query<Row[]>(`SHOW COLUMNS FROM ${tableName}`);
    const names = new Set(columns.map((column) => column.Field as string));
    const legacyDefaults: Record<string, string> =
      tableName === 'experience'
        ? {
            company: "VARCHAR(200) NOT NULL DEFAULT ''",
            position: "VARCHAR(200) NOT NULL DEFAULT ''",
            description: 'TEXT NULL',
            start_date: 'DATE NULL',
            end_date: 'DATE NULL',
            is_current: 'TINYINT(1) NOT NULL DEFAULT 0',
            sort_order: 'INT NOT NULL DEFAULT 0',
          }
        : {
            institution: "VARCHAR(200) NOT NULL DEFAULT ''",
            degree: "VARCHAR(200) NOT NULL DEFAULT ''",
            description: 'TEXT NULL',
            start_date: 'DATE NULL',
            end_date: 'DATE NULL',
            is_current: 'TINYINT(1) NOT NULL DEFAULT 0',
            sort_order: 'INT NOT NULL DEFAULT 0',
          };
    for (const [columnName, definition] of Object.entries(legacyDefaults)) {
      if (names.has(columnName)) {
        await pool.query(`ALTER TABLE ${tableName} MODIFY ${columnName} ${definition}`);
      }
    }
  }

  const [aboutColumns] = await pool.query<Row[]>('SHOW COLUMNS FROM about');
  const aboutNames = new Set(aboutColumns.map((column) => column.Field as string));
  if (aboutNames.has('content')) {
    await pool.query(
      'UPDATE about SET description = COALESCE(NULLIF(description, ?), content) WHERE description IS NULL OR description = ?',
      ['', ''],
    );
  }

  for (const tableName of ['experience', 'education']) {
    const [columns] = await pool.query<Row[]>(`SHOW COLUMNS FROM ${tableName}`);
    const names = new Set(columns.map((column) => column.Field as string));
    if (tableName === 'experience' && names.has('company') && names.has('position')) {
      await pool.query(
        `UPDATE experience SET title = COALESCE(NULLIF(title, ''), position),
         org_name = COALESCE(NULLIF(org_name, ''), company),
         note = COALESCE(note, description),
         when_text = COALESCE(NULLIF(when_text, ''),
           CONCAT(COALESCE(DATE_FORMAT(start_date, '%Y'), ''), ' — ',
                  COALESCE(DATE_FORMAT(end_date, '%Y'), 'Present'))),
         published = COALESCE(published, 1)`,
      );
    }
    if (tableName === 'education' && names.has('institution') && names.has('degree')) {
      await pool.query(
        `UPDATE education SET title = COALESCE(NULLIF(title, ''), degree),
         org_name = COALESCE(NULLIF(org_name, ''), institution),
         note = COALESCE(note, description),
         when_text = COALESCE(NULLIF(when_text, ''),
           CONCAT(COALESCE(DATE_FORMAT(start_date, '%Y'), ''), ' — ',
                  COALESCE(DATE_FORMAT(end_date, '%Y'), 'Present'))),
         published = COALESCE(published, 1)`,
      );
    }
  }

  const [certColumns] = await pool.query<Row[]>('SHOW COLUMNS FROM certifications');
  const certNames = new Set(certColumns.map((column) => column.Field as string));
  if (certNames.has('year')) {
    await pool.query(
      "UPDATE certifications SET earned_date = COALESCE(NULLIF(earned_date, ''), year), year = COALESCE(NULLIF(year, ''), earned_date)",
    );
  }
  if (certNames.has('is_published')) {
    await pool.query('UPDATE certifications SET published = is_published');
  }
}

type SeedData = {
  heroProfile?: {
    name?: string;
    role?: string;
    specialization?: string;
    location?: string;
    github?: string;
    linkedin?: string;
    instagram?: string;
    email?: string;
    imageUrl?: string;
  };
  about?: {
    title?: string;
    description?: string;
    additionalDescription?: string;
    highlights?: string[];
  };
  stack?: Array<{ name?: string; side?: 'front' | 'back'; items?: string[] }>;
  experience?: Array<{
    when?: string;
    title?: string;
    org?: string;
    note?: string;
    published?: boolean;
  }>;
  education?: Array<{
    when?: string;
    title?: string;
    org?: string;
    note?: string;
    published?: boolean;
  }>;
  achievements?: Array<{
    title?: string;
    issuer?: string;
    when?: string;
    description?: string;
    image?: string;
    url?: string;
    published?: boolean;
  }>;
};

async function seedInitialPortfolioData(pool: Pool) {
  let seed: SeedData;
  try {
    const raw = await readFile(
      resolve(process.cwd(), 'data/portfolio.seed.json'),
      'utf8',
    );
    seed = JSON.parse(raw) as SeedData;
  } catch (error) {
    console.warn(
      'Portfolio seed file could not be read; skipping initial seeding.',
      error,
    );
    return;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [[profileCount]] = await connection.query<Row[]>(
      'SELECT COUNT(*) AS count FROM profile',
    );
    if (Number(profileCount.count) === 0 && seed.heroProfile) {
      const p = seed.heroProfile;
      await connection.query(
        `INSERT INTO profile
         (id, name, role, specialization, location, intro, name_color, role_color, github, linkedin, instagram, email, image_url)
         VALUES (?, ?, ?, ?, ?, '', '#ffffff', '#d9b3c9', ?, ?, ?, ?, ?)`,
        [
          randomUUID(),
          p.name || '',
          p.role || '',
          p.specialization || '',
          p.location || '',
          p.github || '',
          p.linkedin || '',
          p.instagram || '',
          p.email || '',
          p.imageUrl || '',
        ],
      );
    }

    const [[aboutCount]] = await connection.query<Row[]>(
      'SELECT COUNT(*) AS count FROM about',
    );
    if (Number(aboutCount.count) === 0 && seed.about) {
      const [aboutColumns] = await connection.query<Row[]>('SHOW COLUMNS FROM about');
      const hasContent = aboutColumns.some((column) => column.Field === 'content');
      await connection.query(
        hasContent
          ? 'INSERT INTO about (id, title, content, description, additional_description, highlights) VALUES (?, ?, ?, ?, ?, ?)'
          : 'INSERT INTO about (id, title, description, additional_description, highlights) VALUES (?, ?, ?, ?, ?)',
        hasContent
          ? [
              randomUUID(),
              seed.about.title || 'About me',
              seed.about.description || '',
              seed.about.description || '',
              seed.about.additionalDescription || '',
              JSON.stringify(seed.about.highlights || []),
            ]
          : [
              randomUUID(),
              seed.about.title || 'About me',
              seed.about.description || '',
              seed.about.additionalDescription || '',
              JSON.stringify(seed.about.highlights || []),
            ],
      );
    }

    const seedCollections: Array<{
      table: string;
      countTable: string;
      items: unknown[] | undefined;
      insert: (item: Record<string, unknown>) => Promise<void>;
    }> = [
      {
        table: 'stack',
        countTable: 'stack',
        items: seed.stack,
        insert: async (item) => {
          await connection.query(
            'INSERT INTO stack (id, name, side, items) VALUES (?, ?, ?, ?)',
            [
              randomUUID(),
              item.name || '',
              item.side === 'front' ? 'front' : 'back',
              JSON.stringify(item.items || []),
            ],
          );
        },
      },
      {
        table: 'experience',
        countTable: 'experience',
        items: seed.experience,
        insert: async (item) => {
          await connection.query(
            'INSERT INTO experience (id, when_text, title, org_name, note, published) VALUES (?, ?, ?, ?, ?, ?)',
            [
              randomUUID(),
              item.when || '',
              item.title || '',
              item.org || '',
              item.note || '',
              item.published === false ? 0 : 1,
            ],
          );
        },
      },
      {
        table: 'education',
        countTable: 'education',
        items: seed.education,
        insert: async (item) => {
          await connection.query(
            'INSERT INTO education (id, when_text, title, org_name, note, published) VALUES (?, ?, ?, ?, ?, ?)',
            [
              randomUUID(),
              item.when || '',
              item.title || '',
              item.org || '',
              item.note || '',
              item.published === false ? 0 : 1,
            ],
          );
        },
      },
      {
        table: 'certifications',
        countTable: 'certifications',
        items: seed.achievements,
        insert: async (item) => {
          await connection.query(
            `INSERT INTO certifications
             (id, title, issuer, earned_date, year, description, certificate_image, certificate_url, is_published, published)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              randomUUID(),
              item.title || '',
              item.issuer || '',
              item.when || '',
              item.when || '',
              item.description || '',
              item.image || '',
              item.url || '',
              item.published === false ? 0 : 1,
              item.published === false ? 0 : 1,
            ],
          );
        },
      },
    ];

    for (const collection of seedCollections) {
      const [[row]] = await connection.query<Row[]>(
        `SELECT COUNT(*) AS count FROM ${collection.countTable}`,
      );
      if (Number(row.count) === 0 && collection.items?.length) {
        for (const item of collection.items) {
          await collection.insert(item as Record<string, unknown>);
        }
      }
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/** Brings projects tables created by older versions up to the current column set without losing rows. */
async function migrateProjects(pool: Pool) {
  let [columns] = await pool.query<Row[]>('SHOW COLUMNS FROM projects');
  const original = new Set(columns.map((column) => column.Field as string));
  const additions: Record<string, string> = {
    title: "VARCHAR(200) NOT NULL DEFAULT ''",
    slug: 'VARCHAR(220) NULL',
    description: 'TEXT NULL',
    image: "VARCHAR(255) NOT NULL DEFAULT ''",
    image_2: "VARCHAR(255) NOT NULL DEFAULT ''",
    image_3: "VARCHAR(255) NOT NULL DEFAULT ''",
    image_4: "VARCHAR(255) NOT NULL DEFAULT ''",
    technologies: 'JSON NULL',
    project_url: "VARCHAR(255) NOT NULL DEFAULT ''",
    github_url: "VARCHAR(255) NOT NULL DEFAULT ''",
    is_published: 'TINYINT(1) NOT NULL DEFAULT 0',
    created_at: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP',
    updated_at: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
  };
  for (const [field, definition] of Object.entries(additions)) {
    if (!original.has(field))
      await pool.query(`ALTER TABLE projects ADD COLUMN ${field} ${definition}`);
  }

  [columns] = await pool.query<Row[]>('SHOW COLUMNS FROM projects');
  const idColumn = columns.find((column) => column.Field === 'id');
  if (idColumn && !/^(char|varchar)\b/i.test(String(idColumn.Type))) {
    await pool.query('ALTER TABLE projects MODIFY id CHAR(36) NOT NULL');
  }

  const [rows] = await pool.query<Row[]>('SELECT * FROM projects');
  const usedSlugs = new Set<string>();
  for (const row of rows) {
    const id = String(row.id);
    const baseSlug = slugify(String(row.title || ''));
    let slug: string = row.slug || `${baseSlug}-${id.slice(-8)}`;
    if (usedSlugs.has(slug)) slug = `${baseSlug}-${id.slice(-8)}`;
    while (usedSlugs.has(slug)) slug = `${slug}-${usedSlugs.size + 1}`;
    usedSlugs.add(slug);

    let tech: unknown = row.technologies ?? row.tags ?? [];
    if (typeof tech === 'string') {
      const rawTech = tech;
      try {
        tech = JSON.parse(rawTech);
      } catch {
        tech = rawTech
          .split(',')
          .map((item: string) => item.trim())
          .filter(Boolean);
      }
    }
    await pool.query(
      `UPDATE projects SET slug = ?, description = ?, image = ?, technologies = ?,
       project_url = ?, github_url = ?, is_published = ? WHERE id = ?`,
      [
        slug,
        String(row.description || row.desc || ''),
        row.image || '',
        JSON.stringify(Array.isArray(tech) ? tech : []),
        row.project_url || row.demo || '',
        row.github_url || row.code || '',
        original.has('published') && !original.has('is_published')
          ? (row.published ?? 0)
          : (row.is_published ?? 0),
        row.id,
      ],
    );
  }

  await pool.query('ALTER TABLE projects MODIFY slug VARCHAR(220) NOT NULL');
  const [indexes] = await pool.query<Row[]>('SHOW INDEX FROM projects');
  if (!indexes.some((index) => index.Key_name === 'uq_projects_slug')) {
    await pool.query('ALTER TABLE projects ADD UNIQUE KEY uq_projects_slug (slug)');
  }
  if (!indexes.some((index) => index.Key_name === 'idx_projects_published_created')) {
    await pool.query(
      'ALTER TABLE projects ADD KEY idx_projects_published_created (is_published, created_at)',
    );
  }
}
