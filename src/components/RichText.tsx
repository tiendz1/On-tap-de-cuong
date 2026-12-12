import { useMemo } from 'react';
import { renderRichTextToHtml } from '../utils/mathRenderer';

interface RichTextProps {
  text?: string;
  preserveNewlines?: boolean;
  className?: string;
}

export function RichText({ text, preserveNewlines = false, className }: RichTextProps) {
  const html = useMemo(
    () => renderRichTextToHtml(text || '', preserveNewlines),
    [text, preserveNewlines]
  );

  if (!text) return null;

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
