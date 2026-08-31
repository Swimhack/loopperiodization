import React, { useRef } from 'react';
import { ImagePlus, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { fieldLabel } from '@/content/editor-utils';
import type { CmsDocumentContent } from '@/content/default-content';

interface FieldsPanelProps {
  draft: CmsDocumentContent;
  selectedFields: string[];
  changedFields: string[];
  onToggleSelect: (path: string) => void;
  onChange: (path: string, value: unknown) => void;
  onUpload: (path: string, file: File) => Promise<void>;
}

export function FieldsPanel(props: FieldsPanelProps) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
      <div className="mx-auto w-full max-w-2xl pb-12">
        <Field value={props.draft} path="" {...props} />
      </div>
    </div>
  );
}

interface FieldProps extends FieldsPanelProps {
  value: unknown;
  path: string;
}

function Field({ value, path, ...rest }: FieldProps) {
  const { selectedFields, changedFields, onToggleSelect, onChange, onUpload } = rest;
  const uploadRef = useRef<HTMLInputElement>(null);

  if (Array.isArray(value)) {
    return (
      <fieldset className="space-y-4 rounded-xl border border-white/10 p-3">
        <legend className="px-1.5 text-[10px] uppercase tracking-[0.14em] text-slate-500">{fieldLabel(path)}</legend>
        {value.map((item, index) => (
          <div key={index} className="border-l-2 border-white/10 pl-3">
            <Field {...rest} value={item} path={`${path}.${index}`} />
          </div>
        ))}
      </fieldset>
    );
  }

  if (value && typeof value === 'object') {
    return (
      <div className={path ? 'space-y-4' : 'space-y-5'}>
        {path && <h3 className="text-[10px] uppercase tracking-[0.14em] text-slate-500">{fieldLabel(path)}</h3>}
        {Object.entries(value).map(([key, child]) => (
          <Field {...rest} key={key} value={child} path={path ? `${path}.${key}` : key} />
        ))}
      </div>
    );
  }

  const selected = selectedFields.includes(path);
  const changed = changedFields.includes(path);
  const isMedia = /(?:image|logo).*url$/i.test(path);
  const text = value == null ? '' : String(value);
  const multiline = text.length > 90 || /(?:body|description|intro|statement|paragraph|outro)/i.test(path);

  return (
    <div
      id={`field-${path.replaceAll('.', '-')}`}
      className={`rounded-xl transition-colors ${
        selected ? 'bg-[#FF1A1A]/5 p-2.5 ring-1 ring-[#FF1A1A]/60' : changed ? 'bg-emerald-500/5 p-2.5 ring-1 ring-emerald-500/30' : ''
      }`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <Label htmlFor={`cms-${path}`} className="min-w-0 truncate text-slate-300">
          {fieldLabel(path)}
        </Label>

        <div className="flex shrink-0 items-center gap-1">
          {isMedia && (
            <>
              <input
                ref={uploadRef}
                className="hidden"
                type="file"
                accept="image/*"
                onChange={event => {
                  const file = event.target.files?.[0];
                  if (file) void onUpload(path, file);
                  event.currentTarget.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => uploadRef.current?.click()}
                className="flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] text-blue-400"
              >
                <ImagePlus className="h-3.5 w-3.5" /> Upload
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => onToggleSelect(path)}
            aria-pressed={selected}
            title={selected ? 'Remove from the AI instruction' : 'Add to the AI instruction'}
            className={`grid h-8 w-8 place-items-center rounded-lg ${
              selected ? 'bg-[#FF1A1A]/20 text-[#FF6B6B]' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="sr-only">{selected ? 'Remove' : 'Add'} {fieldLabel(path)} {selected ? 'from' : 'to'} the AI instruction</span>
          </button>
        </div>
      </div>

      {typeof value === 'boolean' ? (
        <button
          type="button"
          onClick={() => onChange(path, !value)}
          className={`rounded-lg px-3 py-2 text-sm ${value ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-slate-400'}`}
        >
          {value ? 'Enabled' : 'Disabled'}
        </button>
      ) : multiline ? (
        <Textarea
          id={`cms-${path}`}
          value={text}
          onChange={event => onChange(path, event.target.value)}
          rows={Math.min(10, Math.max(3, Math.ceil(text.length / 60)))}
          className="border-white/10 bg-[#0a0f17] text-[15px]"
        />
      ) : (
        <Input
          id={`cms-${path}`}
          value={text}
          inputMode={typeof value === 'number' ? 'numeric' : undefined}
          onChange={event => onChange(path, typeof value === 'number' ? Number(event.target.value) : event.target.value)}
          className="border-white/10 bg-[#0a0f17] text-[15px]"
        />
      )}
    </div>
  );
}
