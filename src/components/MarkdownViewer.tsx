import React from 'react';

interface MarkdownViewerProps {
  content: string;
}

export default function MarkdownViewer({ content }: MarkdownViewerProps) {
  if (!content) {
    return (
      <div className="text-gray-400 italic text-center py-8">
        No content available. Generate insights to view analysis.
      </div>
    );
  }

  // Very robust custom Markdown to HTML renderer using React components
  const parseMarkdown = (text: string) => {
    const lines = text.split('\n');
    let inList = false;
    let listItems: string[] = [];
    const elements: React.ReactNode[] = [];

    const flushList = (key: number) => {
      if (listItems.length > 0) {
        elements.push(
          <ul key={`list-${key}`} className="list-disc pl-6 space-y-2 mb-4 text-gray-700">
            {listItems.map((item, idx) => (
              <li key={`li-${idx}`} dangerouslySetInnerHTML={{ __html: formatInline(item) }} />
            ))}
          </ul>
        );
        listItems = [];
        inList = false;
      }
    };

    const formatInline = (str: string) => {
      // Bold **text**
      let formatted = str.replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-gray-900">$1</strong>');
      // Italics *text*
      formatted = formatted.replace(/\*(.*?)\*/g, '<em class="italic">$1</em>');
      // Inline code `code`
      formatted = formatted.replace(/`(.*?)`/g, '<code class="px-1.5 py-0.5 font-mono text-sm bg-gray-100 rounded text-rose-600">$1</code>');
      return formatted;
    };

    lines.forEach((line, index) => {
      const trimmed = line.trim();

      // Headers
      if (trimmed.startsWith('# ')) {
        flushList(index);
        elements.push(
          <h1 key={index} className="text-2xl font-bold text-gray-950 mt-6 mb-3 border-b border-gray-100 pb-2 flex items-center gap-2">
            {trimmed.slice(2)}
          </h1>
        );
      } else if (trimmed.startsWith('## ')) {
        flushList(index);
        elements.push(
          <h2 key={index} className="text-xl font-semibold text-gray-950 mt-5 mb-2.5 flex items-center gap-2">
            {trimmed.slice(3)}
          </h2>
        );
      } else if (trimmed.startsWith('### ')) {
        flushList(index);
        elements.push(
          <h3 key={index} className="text-lg font-medium text-gray-900 mt-4 mb-2">
            {trimmed.slice(4)}
          </h3>
        );
      }
      // List items
      else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        inList = true;
        listItems.push(trimmed.slice(2));
      } else if (/^\d+\.\s/.test(trimmed)) {
        flushList(index);
        // Numbered list items
        const contentStr = trimmed.replace(/^\d+\.\s/, '');
        elements.push(
          <div key={index} className="flex gap-3 my-4 bg-gray-50/50 p-4 rounded-xl border border-gray-100 shadow-xs">
            <span className="flex-none flex items-center justify-center w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold text-sm">
              {trimmed.match(/^\d+/)![0]}
            </span>
            <div className="flex-1 text-gray-700 text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: formatInline(contentStr) }} />
          </div>
        );
      }
      // Empty line
      else if (trimmed === '') {
        flushList(index);
      }
      // Standard Paragraph
      else {
        if (inList) {
          // If we had a list going and we have a regular line, flush it
          flushList(index);
        }
        elements.push(
          <p key={index} className="text-gray-700 text-sm leading-relaxed mb-4" dangerouslySetInnerHTML={{ __html: formatInline(trimmed) }} />
        );
      }
    });

    flushList(lines.length);
    return elements;
  };

  return (
    <div className="prose max-w-none font-sans bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-xs">
      {parseMarkdown(content)}
    </div>
  );
}
