import { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const markdownPlugins = [remarkGfm];

function AssistantMarkdown({ children }) {
  return <div className="assistant-markdown">
    <ReactMarkdown
      remarkPlugins={markdownPlugins}
      components={{
        a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
        table: ({ node, children, ...props }) => <div className="assistant-table-scroll" role="region" aria-label="Scrollable assistant table" tabIndex={0}><table {...props}>{children}</table></div>,
      }}
    >{children}</ReactMarkdown>
  </div>;
}

export default memo(AssistantMarkdown);
