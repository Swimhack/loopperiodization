import React, { useRef } from 'react';
import { ImagePlus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { fieldElementId, fieldLabel } from '@/content/editor-utils';
import type { CmsValue } from '@/content/default-content';

const MEDIA_FIELD = /(?:image|logo).*url$/i;
const LONG_FIELD = /(?:body|description|intro|statement|paragraph|outro|answer)/i;

interface FieldTreeProps {
  value: unknown;
  path?: string;
  selectedPath: string;
  changedPaths: Set<string>;
  onChange: (path: string, value: CmsValue) => void;
  onSelect: (path: string) => void;
  onUpload: (path: string, file: File) => void;
}

/**
 * Every field, kept as the secondary surface.
 *
 * It is the fallback for anything the assistant should not be trusted with —
 * a booking URL, an image, an exact email address — and the place to make a
 * one-word change without describing it. Laid out in a single column so it fits
 * a phone rather than a desktop side panel.
 */
export function FieldTree({
  value,
  path = '',
  selectedPath,
  changedPaths,
  onChange,
  onSelect,
  onUpload,
}: FieldTreeProps) {
  const upload = useRef<HTMLInputElement>(null);

  if (Array.isArray(value)) {
    return (
      <fieldset className="min-w-0 rounded-xl border border-white/10 p-3 sm:p-4">
        <legend className="px-1.5 text-[11px] uppercase tracking-wider text-slate-500">
          {fieldLabel(path)}
        </legend>
        <div className="space-y-4">
          {value.map((item, index) => (
            <div key={index} className="min-w-0 border-l-2 border-white/10 pl-3">
              <FieldTree
                value={item}
                path={`${path}.${index}`}
                selectedPath={selectedPath}
                changedPaths={changedPaths}
                onChange={onChange}
                onSelect={onSelect}
                onUpload={onUpload}
              />
            </div>
          ))}
        </div>
      </fieldset>
    );
  }

  if (value && typeof value === 'object') {
    return (
      <div className={cn('min-w-0', path ? 'space-y-4' : 'space-y-5')}>
        {path && <h3 className="text-[11px] uppercase tracking-wider text-slate-500">{fieldLabel(path)}</h3>}
        {Object.entries(value).map(([key, child]) => (
          <FieldTree
            key={key}
            value={child}
            path={path ? `${path}.${key}` : key}
            selectedPath={selectedPath}
            changedPaths={changedPaths}
            onChange={onChange}
            onSelect={onSelect}
            onUpload={onUpload}
          />
        ))}
      </div>
    );
  }

  const selected = selectedPath === path;
  const changed = changedPaths.has(path);
  const isMedia = MEDIA_FIELD.test(path);
  const text = value == null ? '' : String(value);
  const multiline = text.length > 90 || LONG_FIELD.test(path);

  return (
    <div
      id={fieldElementId(path)}
      className={cn(
        'min-w-0 rounded-xl transition-colors',
        selected && 'bg-[#FF1A1A]/5 p-3 ring-2 ring-[#FF1A1A]',
      )}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <Label htmlFor={`cms-${path}`} className="min-w-0 truncate text-slate-300">
          {fieldLabel(path)}
          {changed && (
            <span
              title="Unsaved change"
              className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-middle"
            />
          )}
        </Label>
        {isMedia && (
          <>
            <input
              ref={upload}
              className="hidden"
              type="file"
              accept="image/*"
              onChange={event => {
                const file = event.target.files?.[0];
                if (file) onUpload(path, file);
                event.currentTarget.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => upload.current?.click()}
              className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[12px] text-sky-400 hover:bg-white/5"
            >
              <ImagePlus className="h-3.5 w-3.5" /> Upload
            </button>
          </>
        )}
      </div>

      {typeof value === 'boolean' ? (
        <button
          type="button"
          onClick={() => onChange(path, !value)}
          className={cn(
            'min-h-[44px] rounded-lg px-3.5 text-sm',
            value ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-slate-400',
          )}
        >
          {value ? 'Enabled' : 'Disabled'}
        </button>
      ) : multiline ? (
        <Textarea
          id={`cms-${path}`}
          value={text}
          onFocus={() => onSelect(path)}
          onChange={event => onChange(path, event.target.value)}
          rows={Math.min(9, Math.max(3, Math.ceil(text.length / 60)))}
          className="w-full border-white/15 bg-black/40 text-base leading-relaxed sm:text-sm"
        />
      ) : (
        <Input
          id={`cms-${path}`}
          value={text}
          onFocus={() => onSelect(path)}
          onChange={event =>
            onChange(path, typeof value === 'number' ? Number(event.target.value) : event.target.value)
          }
          className="h-11 w-full border-white/15 bg-black/40"
        />
      )}
    </div>
  );
}
