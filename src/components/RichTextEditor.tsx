import React, { useRef, useState } from 'react';
import {
  Bold,
  Eye,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Video,
} from 'lucide-react';
import { extractYouTubeEmbedUrl, sanitizeRichHtml } from '../lib/sanitize';
import { uploadProcessedImage, validateAndCompressImage } from '../lib/imageProcessor';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  getIdToken: () => Promise<string | null>;
}

export function RichTextEditor({ value, onChange, getIdToken }: RichTextEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const inlineFileRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [helperPanel, setHelperPanel] = useState<'none' | 'link' | 'youtube'>('none');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [inlineUploadStatus, setInlineUploadStatus] = useState<string>('');
  const [inlineError, setInlineError] = useState<string>('');

  const insertAroundSelection = (before: string, after: string, placeholder: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}\n${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || placeholder;
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const handleInsertLink = () => {
    setInlineError('');
    const trimmedUrl = linkUrl.trim();
    if (!/^https?:\/\/|^\/|^mailto:|^tel:/i.test(trimmedUrl)) {
      setInlineError('Please enter a valid http:// or https:// URL.');
      return;
    }
    const label = linkText.trim() || trimmedUrl;
    insertAroundSelection(
      `<a href="${trimmedUrl}" target="_blank" rel="noopener noreferrer">`,
      '</a>',
      label
    );
    setLinkUrl('');
    setLinkText('');
    setHelperPanel('none');
  };

  const handleInsertYouTube = () => {
    setInlineError('');
    const embedUrl = extractYouTubeEmbedUrl(youtubeUrl);
    if (!embedUrl) {
      setInlineError('Please paste a valid YouTube video URL (youtube.com/watch?v=... or youtu.be/...).');
      return;
    }
    const snippet = `\n<iframe src="${embedUrl}" title="Embedded YouTube Health Video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>\n`;
    insertAroundSelection(snippet, '', '');
    setYoutubeUrl('');
    setHelperPanel('none');
  };

  const handleInlineImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setInlineError('');
    setInlineUploadStatus('Compressing image...');

    try {
      const processed = await validateAndCompressImage(file);
      const token = await getIdToken();
      if (!token) throw new Error('Please sign in as an admin to upload images.');
      setInlineUploadStatus('Uploading...');
      const uploaded = await uploadProcessedImage(processed, token);
      const altText = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
      insertAroundSelection(
        `\n<figure><img src="${uploaded.imageUrl}" alt="${altText}" /><figcaption>${altText}</figcaption></figure>\n`,
        '',
        ''
      );
      setInlineUploadStatus('');
    } catch (err) {
      setInlineError(err instanceof Error ? err.message : 'Inline image upload failed.');
      setInlineUploadStatus('');
    } finally {
      if (inlineFileRef.current) inlineFileRef.current.value = '';
    }
  };

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#FFF8F0] border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => insertAroundSelection('\n<h2>', '</h2>\n', 'Section Heading')}
            title="Heading 2"
            className="p-2 rounded-md text-[#1F2A5C] hover:bg-white transition-colors cursor-pointer"
          >
            <Heading2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => insertAroundSelection('\n<h3>', '</h3>\n', 'Subheading')}
            title="Heading 3"
            className="p-2 rounded-md text-[#1F2A5C] hover:bg-white transition-colors cursor-pointer"
          >
            <Heading3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => insertAroundSelection('<strong>', '</strong>', 'bold text')}
            title="Bold"
            className="p-2 rounded-md text-[#1F2A5C] hover:bg-white transition-colors cursor-pointer"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => insertAroundSelection('<em>', '</em>', 'italic text')}
            title="Italic"
            className="p-2 rounded-md text-[#1F2A5C] hover:bg-white transition-colors cursor-pointer"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              insertAroundSelection('\n<ul>\n  <li>', '</li>\n  <li>Second point</li>\n</ul>\n', 'First point')
            }
            title="Bullet List"
            className="p-2 rounded-md text-[#1F2A5C] hover:bg-white transition-colors cursor-pointer"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              insertAroundSelection('\n<ol>\n  <li>', '</li>\n  <li>Step two</li>\n</ol>\n', 'Step one')
            }
            title="Numbered List"
            className="p-2 rounded-md text-[#1F2A5C] hover:bg-white transition-colors cursor-pointer"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              insertAroundSelection('\n<blockquote>"', '"</blockquote>\n', 'Inspiring community quote')
            }
            title="Blockquote"
            className="p-2 rounded-md text-[#1F2A5C] hover:bg-white transition-colors cursor-pointer"
          >
            <Quote className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setHelperPanel(helperPanel === 'link' ? 'none' : 'link')}
            title="Insert Link"
            className={`p-2 rounded-md transition-colors cursor-pointer ${
              helperPanel === 'link' ? 'bg-[#1F2A5C] text-white' : 'text-[#1F2A5C] hover:bg-white'
            }`}
          >
            <Link2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => inlineFileRef.current?.click()}
            title="Upload Inline Image"
            className="p-2 rounded-md text-[#1F2A5C] hover:bg-white transition-colors cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" />
          </button>
          <input
            ref={inlineFileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleInlineImageUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => setHelperPanel(helperPanel === 'youtube' ? 'none' : 'youtube')}
            title="Embed YouTube Video"
            className={`p-2 rounded-md transition-colors cursor-pointer ${
              helperPanel === 'youtube' ? 'bg-[#1F2A5C] text-white' : 'text-[#1F2A5C] hover:bg-white'
            }`}
          >
            <Video className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200">
          <button
            type="button"
            onClick={() => setMode('write')}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'write' ? 'bg-[#1F2A5C] text-white' : 'text-slate-600 hover:text-[#1F2A5C]'
            }`}
          >
            Write
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'preview' ? 'bg-[#1F2A5C] text-white' : 'text-slate-600 hover:text-[#1F2A5C]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </button>
        </div>
      </div>

      {/* Inline Helper Panels */}
      {helperPanel === 'link' && (
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-[160px]">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Link Text</label>
            <input
              type="text"
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              placeholder="e.g. WHO Blood Pressure Guide"
              className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-slate-600 mb-1">URL</label>
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <button
            type="button"
            onClick={handleInsertLink}
            className="px-4 py-1.5 rounded-lg bg-[#E8923A] text-white text-sm font-semibold hover:bg-[#CC7620] cursor-pointer"
          >
            Insert Link
          </button>
        </div>
      )}

      {helperPanel === 'youtube' && (
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-[220px]">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              YouTube Video URL
            </label>
            <input
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <button
            type="button"
            onClick={handleInsertYouTube}
            className="px-4 py-1.5 rounded-lg bg-[#E8923A] text-white text-sm font-semibold hover:bg-[#CC7620] cursor-pointer"
          >
            Embed Video
          </button>
        </div>
      )}

      {(inlineUploadStatus || inlineError) && (
        <div className="px-4 py-2 text-xs border-b border-slate-200 bg-slate-50">
          {inlineUploadStatus && <span className="text-[#1F2A5C] font-medium">{inlineUploadStatus}</span>}
          {inlineError && <span className="text-red-700 font-medium">{inlineError}</span>}
        </div>
      )}

      {mode === 'write' ? (
        <textarea
          ref={textareaRef}
          rows={14}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="<p>Write your health article here. Use the toolbar buttons above to add headings, lists, quotes, images, or YouTube videos.</p>"
          className="w-full p-4 text-sm text-slate-800 font-mono leading-relaxed focus:outline-none resize-y"
        />
      ) : (
        <div
          className="p-6 min-h-[320px] article-prose bg-white"
          dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(value || '<p>Nothing to preview yet.</p>') }}
        />
      )}
    </div>
  );
}
