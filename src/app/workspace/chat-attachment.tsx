'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { GalleryAdd, CloseCircle } from 'iconsax-react';

export function imageBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',', 2)[1] ?? '');
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
    reader.readAsDataURL(file);
  });
}

type PickerProps = {
  disabled: boolean;
  onChange: (file: File | null) => void;
  onError: (error: string) => void;
};

export function ChatAttachmentPicker({ disabled, onChange, onError }: PickerProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input type="file" accept="image/png,image/jpeg,image/webp" ref={input} hidden onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        if (file.size > 4 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
          onError('Selecione uma imagem PNG, JPEG ou WebP de até 4 MB.');
          return;
        }
        onError('');
        onChange(file);
      }} />
      <button type="button" disabled={disabled} aria-label="Anexar imagem" title="Anexar imagem" onClick={() => input.current?.click()}>
        <GalleryAdd size={23} color="currentColor" variant="Linear" />
      </button>
    </>
  );
}

export function ChatAttachmentPreview({ file, consent, onConsent, onRemove }: {
  file: File;
  consent: boolean;
  onConsent: (value: boolean) => void;
  onRemove: () => void;
}) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <div className="chat-attachment-preview">
      {src && <Image unoptimized src={src} alt="Prévia do anexo" width={54} height={54} />}
      <label className="check">
        <input type="checkbox" checked={consent} onChange={event => onConsent(event.target.checked)} />
        Autorizo o envio da imagem à Kafox para análise.
      </label>
      <button type="button" aria-label="Remover anexo" title="Remover anexo" onClick={onRemove}>
        <CloseCircle size={22} color="currentColor" variant="Linear" />
      </button>
    </div>
  );
}

export function ChatAttachmentImage({ companionId, messageId }: { companionId: string; messageId: string }) {
  const url = '/api/chat/' + companionId + '/messages/' + messageId + '/image';
  return (
    <a className="chat-attachment-image" href={url} target="_blank" rel="noreferrer">
      <Image unoptimized src={url} alt="Imagem anexada à mensagem" width={320} height={240} />
    </a>
  );
}
