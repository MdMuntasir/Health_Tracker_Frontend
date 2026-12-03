import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/cn";

export interface MarkdownContentProps {
  content: string;
  tone?: "light" | "dark";
  className?: string;
}

/**
 * Renders AI `result` text as markdown (backend returns raw Gemini markdown).
 * The dark variant is used on the Dashboard's AI Insight card; light is ready
 * for the Phase 6 AI pages.
 */
export function MarkdownContent({ content, tone = "light", className }: MarkdownContentProps) {
  const dark = tone === "dark";

  return (
    <div
      className={cn(
        "text-[13.5px] leading-relaxed [&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
        dark ? "text-white/85" : "text-body",
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h3 className={cn("mb-2 mt-4 text-[20px] font-bold leading-snug", dark ? "text-white" : "text-ink")}>
              {children}
            </h3>
          ),
          h2: ({ children }) => (
            <h3 className={cn("mb-2 mt-4 text-[18px] font-bold leading-snug", dark ? "text-white" : "text-ink")}>
              {children}
            </h3>
          ),
          h3: ({ children }) => (
            <h4 className={cn("mb-1.5 mt-3.5 text-[15px] font-semibold", dark ? "text-white" : "text-ink")}>
              {children}
            </h4>
          ),
          h4: ({ children }) => (
            <h5 className={cn("mb-1 mt-3 text-[13.5px] font-semibold", dark ? "text-white" : "text-ink")}>
              {children}
            </h5>
          ),
          p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
          strong: ({ children }) => (
            <strong className={cn("font-semibold", dark ? "text-white" : "text-ink")}>{children}</strong>
          ),
          em: ({ children }) => <em className="italic">{children}</em>,
          ul: ({ children }) => <ul className="mb-3 list-disc space-y-1 pl-4 last:mb-0">{children}</ul>,
          ol: ({ children }) => <ol className="mb-3 list-decimal space-y-1 pl-4 last:mb-0">{children}</ol>,
          li: ({ children }) => <li className="pl-0.5">{children}</li>,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className={cn("font-medium underline underline-offset-2", dark ? "text-white" : "text-primary")}
            >
              {children}
            </a>
          ),
          blockquote: ({ children }) => (
            <blockquote
              className={cn(
                "my-3 border-l-2 pl-3 text-[13px]",
                dark ? "border-white/30 text-white/75" : "border-primary/30 text-body",
              )}
            >
              {children}
            </blockquote>
          ),
          code: ({ children }) => (
            <code
              className={cn(
                "rounded px-1 py-0.5 font-mono text-[12px]",
                dark ? "bg-white/15 text-white" : "bg-[#EEF2F1] text-ink",
              )}
            >
              {children}
            </code>
          ),
          pre: ({ children }) => (
            <pre
              className={cn(
                "my-3 overflow-x-auto rounded-xl p-3 text-[12px] [&>code]:bg-transparent [&>code]:p-0",
                dark ? "bg-black/20 text-white" : "bg-[#F4F7F6] text-ink",
              )}
            >
              {children}
            </pre>
          ),
          hr: () => <hr className={cn("my-4", dark ? "border-white/20" : "border-line")} />,
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto">
              <table className="w-full border-collapse text-left text-[12.5px]">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className={cn("border-b px-2 py-1.5 font-semibold", dark ? "border-white/20 text-white" : "border-line text-ink")}>
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className={cn("border-b px-2 py-1.5", dark ? "border-white/10" : "border-line")}>{children}</td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
