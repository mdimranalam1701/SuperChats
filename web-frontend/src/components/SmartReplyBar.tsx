import clsx from "clsx";

interface Props {
    replies: string[];
    onSelect: (reply: string) => void;
}

export default function SmartReplyBar({ replies, onSelect }: Props) {
    if (replies.length === 0) return null;

    return (
        <div className="px-4 py-2 bg-white border-t border-wa-border/30">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <span className="text-[10px] text-wa-text-light flex-shrink-0">💡</span>
                {replies.map((reply, idx) => (
                    <button
                        key={idx}
                        onClick={() => onSelect(reply)}
                        className="px-3 py-1.5 rounded-full bg-wa-panel-bg hover:bg-wa-teal/10 hover:text-wa-teal text-xs text-wa-text-secondary border border-wa-border/30 transition-colors whitespace-nowrap flex-shrink-0"
                    >
                        {reply}
                    </button>
                ))}
            </div>
        </div>
    );
}
