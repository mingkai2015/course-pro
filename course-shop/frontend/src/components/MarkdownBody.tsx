import ReactMarkdown from 'react-markdown';

export function MarkdownBody({ text }: { text: string }) {
  if (!text?.trim()) {
    return <p className="text-mist text-sm">No content yet.</p>;
  }
  return (
    <div className="content-markdown">
      <ReactMarkdown>{text}</ReactMarkdown>
    </div>
  );
}
