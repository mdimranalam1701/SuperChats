import React, { useEffect, useState, useCallback } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    Image,
    Dimensions,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import { galleryApi } from "../../api/client";
import { Colors, Spacing, FontSize, BorderRadius } from "../../theme";

const NUM_COLUMNS = 3;
const SCREEN_WIDTH = Dimensions.get("window").width;
const ITEM_SIZE = (SCREEN_WIDTH - Spacing.lg * 2 - Spacing.xs * (NUM_COLUMNS - 1)) / NUM_COLUMNS;

interface MediaItem {
    _id: string;
    messageType: string;
    mediaUrl: string;
    mediaThumbnail?: string;
    createdAt: string;
}

export default function MediaGalleryScreen({ route }: any) {
    const { conversationId } = route.params;
    const [media, setMedia] = useState<MediaItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filter, setFilter] = useState<string | undefined>(undefined);

    const fetchMedia = useCallback(async () => {
        setIsLoading(true);
        try {
            const { data } = await galleryApi.getMedia(
                conversationId,
                filter,
                undefined,
                60
            );
            if (data.success && data.data) {
                setMedia((data.data as any).media ?? []);
            }
        } catch {
            setMedia([]);
        } finally {
            setIsLoading(false);
        }
    }, [conversationId, filter]);

    useEffect(() => {
        fetchMedia();
    }, [fetchMedia]);

    const renderItem = useCallback(({ item }: { item: MediaItem }) => {
        const isImage = item.messageType === "image";
        const isVideo = item.messageType === "video";

        return (
            <TouchableOpacity style={styles.gridItem} activeOpacity={0.8}>
                {isImage || isVideo ? (
                    <Image
                        source={{ uri: item.mediaThumbnail ?? item.mediaUrl }}
                        style={styles.thumbnail}
                    />
                ) : (
                    <View style={[styles.thumbnail, styles.fileThumb]}>
                        <Text style={styles.fileIcon}>
                            {item.messageType === "audio" ? "🎵" : "📎"}
                        </Text>
                    </View>
                )}
                {isVideo && (
                    <View style={styles.videoOverlay}>
                        <Text style={styles.playIcon}>▶</Text>
                    </View>
                )}
            </TouchableOpacity>
        );
    }, []);

    const filters = [
        { label: "All", value: undefined },
        { label: "Photos", value: "image" },
        { label: "Videos", value: "video" },
        { label: "Audio", value: "audio" },
        { label: "Files", value: "file" },
    ];

    return (
        <View style={styles.container}>
            {/* Filter Tabs */}
            <View style={styles.filterRow}>
                {filters.map((f) => (
                    <TouchableOpacity
                        key={f.label}
                        style={[
                            styles.filterTab,
                            filter === f.value && styles.filterTabActive,
                        ]}
                        onPress={() => setFilter(f.value)}
                    >
                        <Text
                            style={[
                                styles.filterText,
                                filter === f.value && styles.filterTextActive,
                            ]}
                        >
                            {f.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {isLoading ? (
                <ActivityIndicator
                    style={{ flex: 1 }}
                    color={Colors.primary}
                    size="large"
                />
            ) : (
                <FlashList
                    data={media}
                    renderItem={renderItem}
                    keyExtractor={(item) => item._id}
                    numColumns={NUM_COLUMNS}
                    estimatedItemSize={ITEM_SIZE}
                    contentContainerStyle={styles.grid}
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <Text style={styles.emptyIcon}>📁</Text>
                            <Text style={styles.emptyText}>No media yet</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    filterRow: {
        flexDirection: "row",
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        gap: Spacing.xs,
        borderBottomWidth: 1,
        borderBottomColor: Colors.divider,
    },
    filterTab: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
        borderRadius: BorderRadius.full,
        backgroundColor: Colors.surface,
    },
    filterTabActive: {
        backgroundColor: Colors.primary,
    },
    filterText: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
    },
    filterTextActive: {
        color: Colors.textInverse,
        fontWeight: "600",
    },
    grid: {
        padding: Spacing.lg,
        gap: Spacing.xs,
    },
    gridItem: {
        width: ITEM_SIZE,
        height: ITEM_SIZE,
        borderRadius: BorderRadius.sm,
        overflow: "hidden",
    },
    thumbnail: {
        width: "100%",
        height: "100%",
        backgroundColor: Colors.surface,
    },
    fileThumb: {
        justifyContent: "center",
        alignItems: "center",
    },
    fileIcon: {
        fontSize: 32,
    },
    videoOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "rgba(0,0,0,0.3)",
    },
    playIcon: {
        fontSize: 24,
        color: "#FFF",
    },
    empty: {
        alignItems: "center",
        paddingTop: 80,
    },
    emptyIcon: {
        fontSize: 48,
        marginBottom: Spacing.lg,
    },
    emptyText: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
    },
});
