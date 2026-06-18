import { useState, useRef, useEffect } from "react";

interface Props {
    onSelect: (emoji: string) => void;
    onClose: () => void;
}

const EMOJI_CATEGORIES: Record<string, string[]> = {
    "Smileys": ["😀", "😃", "😄", "😁", "😅", "😂", "🤣", "😊", "😇", "🙂", "😉", "😌", "😍", "🥰", "😘", "😗", "😙", "😚", "😋", "😛", "😝", "😜", "🤪", "🤨", "🧐", "🤓", "😎", "🤩", "🥳", "😏", "😒", "😞", "😔", "😟", "😕", "🙁", "😣", "😖", "😫", "😩", "🥺", "😢", "😭", "😤", "😠", "😡", "🤬", "🤯", "😳", "🥵", "🥶", "😱", "😨", "😰", "😥", "😓", "🤗", "🤔", "🤭", "🤫", "🤥", "😶", "😐", "😑", "😬", "🙄", "😯", "😦", "😧", "😮", "😲", "🥱", "😴", "🤤", "😪", "😵", "🤐", "🥴", "🤢", "🤮", "🤧", "😷", "🤒", "🤕"],
    "Gestures": ["👋", "🤚", "🖐", "✋", "🖖", "👌", "🤌", "🤏", "✌️", "🤞", "🤟", "🤘", "🤙", "👈", "👉", "👆", "🖕", "👇", "☝️", "👍", "👎", "✊", "👊", "🤛", "🤜", "👏", "🙌", "👐", "🤲", "🤝", "🙏", "✍️", "💪", "🦾", "🦿", "🦵", "🦶", "👂", "🦻", "👃", "🧠", "🫀", "🫁", "🦷", "🦴", "👀", "👁", "👅", "👄"],
    "Hearts": ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❣️", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "💟", "♥️", "🫶"],
    "Objects": ["🎉", "🎊", "🎈", "🎁", "🎄", "🎃", "🎗", "🎟", "🎫", "🎖", "🏆", "🏅", "🥇", "🥈", "🥉", "⚽", "🏀", "🏈", "⚾", "🎾", "🏐", "🏉", "🎱", "🏓", "🏸", "🥅", "⛳", "🎯", "🏹", "🎣", "🤿", "🥊", "🥋", "🎽", "🛹", "🛼", "🎿", "🛷", "🥌", "🎲", "♟", "🎮", "🕹", "🎰"],
    "Nature": ["🌸", "💐", "🌷", "🌹", "🥀", "🌺", "🌻", "🌼", "🌱", "🌲", "🌳", "🌴", "🌵", "🌾", "🌿", "☘️", "🍀", "🍁", "🍂", "🍃", "🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🙈", "🙉", "🙊", "🐒", "🐔", "🐧", "🐦", "🐤", "🐣", "🐥", "🦆", "🦅", "🦉", "🦇", "🐺", "🐗", "🐴", "🦄", "🐝", "🐛", "🦋", "🐌", "🐞"],
    "Food": ["🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🫐", "🍈", "🍒", "🍑", "🥭", "🍍", "🥥", "🥝", "🍅", "🍆", "🥑", "🥦", "🥬", "🥒", "🌶", "🫑", "🌽", "🥕", "🧄", "🧅", "🥔", "🍠", "🥐", "🥯", "🍞", "🥖", "🥨", "🧀", "🥚", "🍳", "🧈", "🥞", "🧇", "🥓", "🥩", "🍗", "🍖", "🌭", "🍔", "🍟", "🍕", "🫓", "🥪", "🥙", "🧆", "🌮", "🌯", "🫔", "🥗", "🥘", "🍝", "🍜", "🍲", "🍛", "🍣", "🍱", "🥟", "🦪", "🍤", "🍙", "🍚", "🍘", "🍥", "🥠", "🥮", "🍢", "🍡", "🍧", "🍨", "🍦", "🥧", "🧁", "🍰", "🎂", "🍮", "🍭", "🍬", "🍫", "🍿", "🧂"],
};

export default function EmojiPicker({ onSelect, onClose }: Props) {
    const [activeCategory, setActiveCategory] = useState("Smileys");
    const [searchQuery, setSearchQuery] = useState("");
    const pickerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
                onClose();
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [onClose]);

    const categories = Object.keys(EMOJI_CATEGORIES);

    const filteredEmojis = searchQuery
        ? Object.values(EMOJI_CATEGORIES).flat()
        : EMOJI_CATEGORIES[activeCategory] || [];

    return (
        <div
            ref={pickerRef}
            className="absolute bottom-full left-0 mb-2 w-[320px] bg-white rounded-2xl shadow-xl border border-wa-border/50 overflow-hidden animate-slide-in z-50"
        >
            {/* Search */}
            <div className="p-2 border-b border-wa-border/30">
                <input
                    type="text"
                    placeholder="Search emoji..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-wa-panel-bg text-sm outline-none focus:ring-2 focus:ring-wa-teal/20"
                />
            </div>

            {/* Category tabs */}
            {!searchQuery && (
                <div className="flex overflow-x-auto border-b border-wa-border/30 px-1">
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setActiveCategory(cat)}
                            className={`px-3 py-2 text-xs whitespace-nowrap transition-colors ${activeCategory === cat
                                    ? "text-wa-teal border-b-2 border-wa-teal font-medium"
                                    : "text-wa-text-secondary hover:text-wa-text-primary"
                                }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
            )}

            {/* Emoji grid */}
            <div className="p-2 max-h-[200px] overflow-y-auto">
                <div className="grid grid-cols-8 gap-0.5">
                    {filteredEmojis.map((emoji, idx) => (
                        <button
                            key={`${emoji}-${idx}`}
                            onClick={() => {
                                onSelect(emoji);
                                onClose();
                            }}
                            className="w-9 h-9 flex items-center justify-center text-xl hover:bg-wa-panel-bg rounded-lg transition-colors hover:scale-110"
                        >
                            {emoji}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
