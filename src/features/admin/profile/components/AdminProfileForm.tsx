'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, Save, Upload } from 'lucide-react';
import { ChangeEvent, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

import { MAX_IMAGE_BYTES, MAX_IMAGE_MB } from '@/lib/image-upload';
import { initials } from '@/lib/utils';
import {
  getAdminHero,
  saveAdminHero,
  uploadAdminHeroImage,
} from '../api';
import {
  heroProfileSchema,
  type HeroProfileFormValues,
} from '../schemas';

const defaultValues: HeroProfileFormValues = {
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

export default function AdminProfileForm() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [message, setMessage] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<HeroProfileFormValues>({
    resolver: zodResolver(heroProfileSchema),
    defaultValues,
  });

  const name = watch('name');
  const imageUrl = watch('imageUrl');
  const displayedImage = previewUrl || imageUrl;

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    const loadHero = async () => {
      try {
        const data = await getAdminHero();

        reset({
          name: data.name ?? '',
          role: data.role ?? '',
          specialization: data.specialization ?? '',
          location: data.location ?? '',
          nameColor: data.nameColor ?? '#ffffff',
          roleColor: data.roleColor ?? '#d9b3c9',
          github: data.github ?? '',
          linkedin: data.linkedin ?? '',
          instagram: data.instagram ?? '',
          email: data.email ?? '',
          imageUrl: data.imageUrl ?? '',
        });
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Unable to load profile.');
      } finally {
        setLoading(false);
      }
    };

    loadHero();
  }, [reset]);

  const handleImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

    setMessage('');

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setMessage('Please select a JPG, PNG, or WEBP image.');
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setMessage(`Image must be ${MAX_IMAGE_MB} MB or smaller.`);
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const localPreview = URL.createObjectURL(file);

    setPreviewUrl(localPreview);
    setUploading(true);

    try {
      const uploaded = await uploadAdminHeroImage(file);

      setValue('imageUrl', uploaded.url, {
        shouldDirty: true,
        shouldValidate: true,
      });

      setPreviewUrl('');
      setMessage('Image uploaded. Save changes to update the profile.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (values: HeroProfileFormValues) => {
    setSaving(true);
    setMessage('');

    try {
      const saved = await saveAdminHero(values);

      reset(saved);
      setPreviewUrl('');
      setMessage('Profile updated successfully.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <section className="my-5 rounded-lg border border-border bg-card p-6 text-card-foreground max-sm:p-4">
        <div className="flex min-h-40 items-center justify-center">
          <LoaderCircle className="size-5 animate-spin" />
        </div>
      </section>
    );
  }

  return (
    <section className="my-5 rounded-lg border border-border bg-card p-6 text-card-foreground max-sm:p-4">
      <div className="mb-5">
        <div>
          <span className="text-sm text-muted-foreground">Profile</span>
          <h2 className="mt-1 text-xl font-semibold">Profile / Hero</h2>
          <p className="text-sm text-muted-foreground">Manage the information displayed on your portfolio hero section.</p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6">
        <div className="grid gap-6 md:grid-cols-[180px_1fr]">
          <div className="space-y-3">
            <span className="block text-sm font-medium text-foreground">Profile Image</span>

            <div className="flex size-36 items-center justify-center overflow-hidden rounded-full border border-border bg-muted">
              {displayedImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={displayedImage}
                  alt="Profile preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-3xl font-semibold text-muted-foreground">
                  {initials(name || 'Profile')}
                </span>
              )}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground hover:bg-muted">
              {uploading ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Upload className="size-4" />
              )}

              {uploading ? 'Uploading...' : 'Choose image'}

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={handleImageChange}
                disabled={uploading}
              />
            </label>
            {imageUrl ? (
              <button
                type="button"
                className="block text-left text-sm text-muted-foreground underline underline-offset-4"
                disabled={uploading || saving}
                onClick={() => {
                  setValue('imageUrl', '', { shouldDirty: true, shouldValidate: true });
                  setMessage('Image removal will take effect when you save the profile.');
                }}>
                Remove profile image
              </button>
            ) : null}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="name" className="block text-sm font-medium text-foreground">
                Name
              </label>

              <input
                id="name"
                {...register('name')}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
              />

              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="role" className="block text-sm font-medium text-foreground">
                Role
              </label>

              <input
                id="role"
                {...register('role')}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
              />

              {errors.role && (
                <p className="text-sm text-destructive">{errors.role.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="specialization"
                className="block text-sm font-medium text-foreground">
                Specialization
              </label>

              <input
                id="specialization"
                {...register('specialization')}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
              />

              {errors.specialization && (
                <p className="text-sm text-destructive">{errors.specialization.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="location" className="block text-sm font-medium text-foreground">
                Location
              </label>

              <input
                id="location"
                {...register('location')}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
              />

              {errors.location && (
                <p className="text-sm text-destructive">{errors.location.message}</p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Hero text colors</h3>

            <p className="text-sm text-muted-foreground">
              Choose the colors used for your name and role.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {(
              [
                ['nameColor', 'Name color'],
                ['roleColor', 'Role color'],
              ] as const
            ).map(([field, label]) => (
              <label
                key={field}
                htmlFor={field}
                className="flex items-center gap-3 text-sm font-medium text-foreground">
                <input
                  id={field}
                  type="color"
                  {...register(field)}
                  className="size-10 cursor-pointer rounded border border-border bg-background p-1"
                />

                <span>
                  {label}{' '}
                  <span className="font-normal text-muted-foreground">
                    {watch(field).toUpperCase()}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-semibold text-foreground">Social links</h3>

          <div className="grid gap-5 md:grid-cols-2">
            {(
              [
                ['github', 'GitHub', 'https://github.com/...'],
                ['linkedin', 'LinkedIn', 'https://linkedin.com/in/...'],
                ['instagram', 'Instagram', 'https://instagram.com/...'],
                ['email', 'Email', 'you@example.com'],
              ] as const
            ).map(([field, label, placeholder]) => (
              <div className="space-y-2" key={field}>
                <label htmlFor={field} className="block text-sm font-medium text-foreground">
                  {label}
                </label>

                <input
                  id={field}
                  type={field === 'email' ? 'email' : 'url'}
                  placeholder={placeholder}
                  {...register(field)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
                />

                {errors[field] && (
                  <p className="text-sm text-destructive">{errors[field]?.message}</p>
                )}
              </div>
            ))}
          </div>
        </div>

        {message && (
          <p
            className={
              message.includes('success') || message.includes('uploaded')
                ? 'text-sm text-muted-foreground'
                : 'text-sm text-destructive'
            }>
            {message}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || uploading}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">
            {saving ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}

            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </section>
  );
}
