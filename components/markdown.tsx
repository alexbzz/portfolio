import ReactMarkdown from "react-markdown";
import { Picture } from "./picture";

export function Markdown({ children }: { children: string }) {
  return (
    <div className="md">
      <ReactMarkdown
        skipHtml
        components={{ img: ({ src, alt }) => (typeof src === "string" && src ? <Picture src={src} alt={alt ?? ""} /> : null) }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
