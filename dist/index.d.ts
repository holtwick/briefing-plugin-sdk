import { $ as RoomPanes, $t as PeerStream, A as TranslatorPair, At as PluginLocales, B as AppComponentPlacement, Bt as VideoProcessor, C as computedStageLayout, Cn as union, Ct as AppShortcutsApi, D as tooltipShortcut, Dn as LoggerInterface, Dt as pluginTypeMeta, E as menuShortcut, En as LogLevelAliasType, Et as BriefingTypeMetaExtensions, F as TranscriberResult, Ft as MediaManager, G as AppMenuItem, Gt as PeerDataChannel, H as AppGlobalContext, Ht as AppEmitter, I as TranscriberStatus, It as MediaManagerDeviceInfo, J as AppPlugin, Jt as RoomEvents, K as AppMenuSection, Kt as PeerDataChannelEvents, L as PointerApi, Lt as MediaStartOptions, M as TRANSCRIBER_SAMPLE_RATE, Mt as PeopleMedia, N as TranscriberApi, Nt as ModerationApi, O as getAppContext, Ot as LocaleMessages, P as TranscriberModel, Pt as ModerationRole, Q as UsersItemProps, Qt as ConnectionRoute, R as manifestSchema, Rt as MediaState, S as computedComponents, Sn as tuple, St as AppShortcutHold, T as menuSectionItems, Tn as DisposerFunction, Tt as AppPluginContextApi, U as AppLeaveGuard, Ut as VideoView, V as AppComponentSidebar, Vt as VideoProcessorOptions, Wt as OpenPeerDataChannel, X as StageTileItem, Xt as RoomRejectReason, Y as AppPluginContext, Yt as RoomMode, Z as StageTileProps, Zt as RoomState, _ as setupFileTransport, _n as real, _t as SyncSnapshotObject, a as SyncMapRule, an as Type, at as StageFileTarget, b as deviceStorage, bn as string, bt as AppShortcut, c as SyncStringRule, cn as boolean, ct as StageApi, d as StreamViewSlot, dn as func, dt as SyncApi, en as RoomVisitor, et as RoomVisitorState, f as PointerLayer, fn as int, ft as SyncChange, g as FileTransportOptions, gn as object, gt as SyncSnapshot, h as FileTransport, hn as number, ht as SyncReceiveGuard, i as SyncFieldRule, in as Infer, it as StageFileOpenOptions, j as TRANSCRIBER_MAX_SECONDS, jt as PeopleApi, k as TranslatorApi, kt as LocaleSource, l as createSyncGuard, ln as double, lt as StageDocOpenOptions, m as PointerSize, mn as none, mt as SyncOrigin, n as SYNC_GUARD_STRING_MAX, nn as SendParameters, nt as AppDocumentFiles, o as SyncNumberRule, on as any, ot as StageFilesApi, p as PointerFit, pn as literal, pt as SyncGuardContext, q as AppNotice, qt as Room, r as SyncBooleanRule, rn as TrackStats, rt as StageFileInfo, s as SyncScalarRule, sn as array, st as STAGE_LAYOUT_DEFAULT, t as SYNC_GUARD_KEYS_MAX, tn as RoomVisitorEvents, tt as SpeakerState, u as StreamView, un as float, ut as StageDocument, v as DeviceStorageLike, vn as record, vt as SyncedObject, w as computedStageLayouts, wn as UseDisposeWithUtils, wt as AppPluginBase, x as chooseStageLayout, xn as stringLiterals, xt as AppShortcutEntry, y as deviceRemembered, yn as rpc, yt as AppKeyTarget, z as AppComponent, zt as ProcessedVideoTrack } from "./plugin-3dd5ef9b.js";
export declare function Logger(name?: string, level?: LogLevelAliasType): LoggerInterface;
declare namespace z_collection_d_exports {
  export { any, array, boolean, double, stringLiterals as enum, float, func, Infer as infer, int, literal, none, number, object, real, record, rpc, string, tuple, Type as type, union };
}
/**
 * Generate a short, collision-resistant identifier of `len` base62 characters,
 * each drawn **uniformly** from the 62-symbol alphabet (~5.95 bits/char, so
 * `len` chars ≈ `len * 5.95` bits).
 *
 * Prefer this over slicing a fixed-width {@link uuidB62}: a slice loses entropy
 * because `2^128` sits just above `62^21`, which constrains the leading digit
 * (an 8-char prefix carries ~45 bits, not the full ~48). Here every character
 * is independent and unbiased (rejection sampling drops the `byte % 62` tail),
 * so the full per-character entropy is realized.
 *
 * Intended for ids whose uniqueness scope is a single container - a document's
 * block map, a block's span map - not global identifiers (use {@link uuid} for
 * those). Purely random, not sortable.
 *
 * @param len - number of characters (default 12, ~71 bits)
 * @returns base62 string of length `len`
 */
export declare function uuidShort(len?: number): string;
/**
 * Generate an identifier using the current encoding mode.
 *
 * If the default encoding is configured with `sorted=true`, this returns a
 * sortable SUID; otherwise a random UUID is returned.
 *
 * @returns encoded identifier string
 */
export declare function uuid(): string;
/**
 * Every local stream is sent under a name, the receiver gets it back as the
 * key of `visitor.streamsRemote`. The name tells what the stream shows:
 *
 * - `video` - the main camera, together with the microphone
 * - `video:<id>` - an additional camera, video only (e.g. the back camera)
 * - `desktop` / `desktop:<id>` - a shared screen or window
 *
 * Unknown names count as camera, like the core did before names had a kind.
 */
type StreamKind = 'camera' | 'screen';
export declare const STREAM_NAME_CAMERA = "video";
export declare const STREAM_NAME_SCREEN = "desktop";
export declare function streamKind(name?: string): StreamKind;
export declare function isScreenStream(name?: string): boolean;
export declare function isCameraStream(name?: string): boolean;
/** The main camera stream, the one carrying the microphone */
export declare function isMainCameraStream(name?: string): boolean;
/** `makeStreamName('screen', 'a1')` → `desktop:a1`; without id the plain prefix */
export declare function makeStreamName(kind: StreamKind, id?: string): string;
/**
 * Id of the shared state (`sync.getYDoc`, `sync.getMO`) of one stage
 * document. Without a `docId` (an older stage) the plain type name, like it
 * was when there was only one document per type.
 */
export declare function documentSyncId(type: string, docId?: string): string;
/**
 * Tell screen reader users about a change they caused without looking, e.g.
 * "Microphone off" after a shortcut. Polite: read after what is being read.
 * Pass translated text. Shown by `AnnounceRegion`, which the always-on
 * plugin `app` mounts once; without it nothing is read.
 */
export declare function announce(text: string): void;
/**
 * Error boundary around components of other plugins (a document, a tile
 * decoration, a whole layout): one that fails while rendering is replaced
 * by `fallback`, or by nothing with `silent`, instead of breaking the rest
 * of the room. The error is logged with `name`.
 *
 * @example
 * ```vue
 * <PluginErrorBoundary v-for="c in decorations" :key="c.name" :name="c.name" silent>
 *   <component :is="c.component" v-bind="tile" />
 * </PluginErrorBoundary>
 * ```
 */
export declare const PluginErrorBoundary: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
  /** For the log, e.g. the plugin or component name */
  name: {
    type: StringConstructor;
    default: undefined;
  };
  /** Text shown in place of the failed content (translated) */
  fallback: {
    type: StringConstructor;
    default: undefined;
  };
  /** Show nothing in place of the failed content */
  silent: {
    type: BooleanConstructor;
    default: boolean;
  };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
  [key: string]: any;
}> | import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
  [key: string]: any;
}>[] | null | undefined, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
  /** For the log, e.g. the plugin or component name */
  name: {
    type: StringConstructor;
    default: undefined;
  };
  /** Text shown in place of the failed content (translated) */
  fallback: {
    type: StringConstructor;
    default: undefined;
  };
  /** Show nothing in place of the failed content */
  silent: {
    type: BooleanConstructor;
    default: boolean;
  };
}>> & Readonly<{}>, {
  name: string;
  fallback: string;
  silent: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
/**
 * Reads byte ranges of a remote file in fixed blocks: caches the most recent
 * blocks (seeking back costs nothing), fetches a few blocks ahead of every
 * read (playback rarely waits), and asks for each block only once, however
 * many reads need it at the same time.
 */
interface RangeReaderOptions {
  size: number;
  blockSize: number;
  /** Bytes of block `index`: `blockSize` of them, fewer for the last block */
  fetchBlock: (index: number) => Promise<Uint8Array>;
  /** Blocks fetched ahead of the last block of a read */
  prefetch?: number;
  /** Blocks kept, least recently used are dropped */
  maxBlocks?: number;
}
interface RangeReader {
  /** Bytes `[start, end)` */
  read: (start: number, end: number) => Promise<Uint8Array>;
  /** Number of blocks held or in flight */
  readonly cachedBlocks: number;
}
export declare function createRangeReader(opt: RangeReaderOptions): RangeReader;
/** The bytes behind a virtual file, see `serveVirtualFile()` */
interface VirtualFileSource {
  /** Total size in bytes, known up front */
  size: number;
  /** MIME type, e.g. `video/mp4` - the media element needs it for some containers */
  type?: string;
  /**
   * Bytes `[start, end)`, exactly `end - start` of them. Called on demand
   * while the file is played; may be slow (e.g. fetched from a peer).
   */
  read: (start: number, end: number) => Promise<Uint8Array | ArrayBuffer>;
  /**
   * Paces buffering ahead: resolves when bytes from `start` on are wanted.
   * Asked only when the media element reads on after a shortened response
   * (at most `VIRTUAL_FILE_MAX_RESPONSE` each), never for a seek or the
   * first request. Without it the element buffers as far as its cache
   * allows - Firefox the whole file. The worker stops waiting after two
   * minutes.
   */
  whenWanted?: (start: number) => Promise<void>;
}
/** A file served by the service worker, see `serveVirtualFile()` */
interface VirtualFile {
  /** Same-origin URL, e.g. for `<video src>` */
  url: string;
  /** Stops serving; requests for the URL then fail with 404 */
  dispose: () => void;
}
/**
 * Serves bytes the page provides as a same-origin URL, through the service
 * worker - e.g. to play a video in `<video src>` that is fetched piece by
 * piece from a peer. The media element asks for byte ranges as it plays and
 * seeks; `source.read()` is called for exactly those.
 *
 * An uncontrolled page with a registered worker (first visit, hard reload)
 * is taken over by the worker first, which may take a few seconds.
 *
 * Resolves `undefined` where this is not possible: no service worker
 * (private mode, development build, the worker does not take control in
 * time) or the active one predates this feature. Fall back to a whole-file
 * `Blob` URL then.
 *
 * The file is served while the page is open and until `dispose()`.
 *
 * @example
 * ```ts
 * const file = await serveVirtualFile({ size, type: 'video/mp4', read: (start, end) => fetchRange(start, end) })
 * video.src = file?.url ?? URL.createObjectURL(await downloadAll())
 * ```
 */
export declare function serveVirtualFile(source: VirtualFileSource): Promise<VirtualFile | undefined>;
export { type AppComponent, type AppComponentPlacement, type AppComponentSidebar, type AppDocumentFiles, type AppEmitter, type AppGlobalContext, type AppKeyTarget, type AppLeaveGuard, type AppMenuItem, type AppMenuSection, type AppNotice, AppPlugin, AppPluginBase, type AppPluginContext, type AppPluginContextApi, type AppShortcut, type AppShortcutEntry, type AppShortcutHold, type AppShortcutsApi, type BriefingTypeMetaExtensions, type ConnectionRoute, type DeviceStorageLike, type DisposerFunction, type FileTransport, type FileTransportOptions, type LocaleMessages, type LocaleSource, type LoggerInterface, type MediaManager, type MediaManagerDeviceInfo, type MediaStartOptions, type MediaState, type ModerationApi, type ModerationRole, type OpenPeerDataChannel, type PeerDataChannel, type PeerDataChannelEvents, type PeerStream, type PeopleApi, type PeopleMedia, type PluginLocales, type PointerApi, type PointerFit, PointerLayer, type PointerSize, type ProcessedVideoTrack, type RangeReader, type RangeReaderOptions, type Room, type RoomEvents, type RoomMode, type RoomPanes, type RoomRejectReason, type RoomState, type RoomVisitor, type RoomVisitorEvents, type RoomVisitorState, STAGE_LAYOUT_DEFAULT, SYNC_GUARD_KEYS_MAX, SYNC_GUARD_STRING_MAX, type SendParameters, type SpeakerState, type StageApi, type StageDocOpenOptions, type StageDocument, type StageFileInfo, type StageFileOpenOptions, type StageFileTarget, type StageFilesApi, type StageTileItem, type StageTileProps, type StreamKind, StreamView, type StreamViewSlot, type SyncApi, type SyncBooleanRule, type SyncChange, type SyncFieldRule, type SyncGuardContext, type SyncMapRule, type SyncNumberRule, type SyncOrigin, type SyncReceiveGuard, type SyncScalarRule, type SyncSnapshot, type SyncSnapshotObject, type SyncStringRule, type SyncedObject, TRANSCRIBER_MAX_SECONDS, TRANSCRIBER_SAMPLE_RATE, type TrackStats, type TranscriberApi, type TranscriberModel, type TranscriberResult, type TranscriberStatus, type TranslatorApi, type TranslatorPair, type Type, type UseDisposeWithUtils, type UsersItemProps, type VideoProcessor, type VideoProcessorOptions, type VideoView, type VirtualFile, type VirtualFileSource, chooseStageLayout, computedComponents, computedStageLayout, computedStageLayouts, createSyncGuard, deviceRemembered, deviceStorage, getAppContext, manifestSchema, menuSectionItems, menuShortcut, pluginTypeMeta, setupFileTransport, tooltipShortcut, z_collection_d_exports as z };