import { App, Component, PropType, Raw, Ref, SlotsType } from "vue";
import { NavigationGuardWithThis, NavigationHookAfter, RouteRecordRaw, Router } from "vue-router";
import * as Y from "yjs";
type LogLevel = number;
declare const LogLevelAlias: Record<string, LogLevel>;
type LogLevelAliasKey = keyof typeof LogLevelAlias;
type LogLevelAliasType = number | boolean | LogLevelAliasKey;
interface LogMessage {
  level: LogLevel;
  name: string;
  messages: any[];
  line?: number;
  file?: string;
  timestamp?: number;
}
type LogMessageCompact = [timestamp: number, level: LogLevel, name: string, ...messages: any[]];
type LogHandler = (msg: LogMessage) => void;
interface LoggerInterface {
  (...messages: any[]): void;
  /** @deprecated use .level = LogLevel.off or LogLevel.all */
  active: boolean;
  level: LogLevel;
  generic: (level: LogLevel, ...messages: any[]) => void;
  debug: (...messages: any[]) => void;
  info: (...messages: any[]) => void;
  warn: (...messages: any[]) => void;
  error: (...messages: any[]) => void;
  /**
   * Throws if condition is not truthy.
   *
   * **Attention!**  Due to a bug in typescript you will need to explicitly set the `LoggerInterface` type in
   * order to have the assertions having an effect on unreachable code. Example:
   *
   * ```
   * const log: LoggerInterface = Logger('xxx')
   * ```
   *
   * Bug https://github.com/microsoft/TypeScript/issues/50363#issuecomment-1219811447
   */
  assert: (condition: unknown, ...messages: any[]) => asserts condition;
  /**
   * Always throws.
   *
   * **Attention!** Due to a bug in typescript you will need to explicitly set the `LoggerInterface` type in
   * order to have the assertions having an effect on unreachable code. Example:
   *
   * ```
   * const log: LoggerInterface = Logger('xxx')
   * ```
   *
   * Bug https://github.com/microsoft/TypeScript/issues/50363#issuecomment-1219811447
   */
  fatal: (...messages: any[]) => never;
  extend: (prefix: string) => LoggerInterface;
  factory?: LoggerContextInterface;
  label: string;
}
interface LoggerContextInterface {
  (name?: string, level?: LogLevelAliasType): LoggerInterface;
  registerHandler: (handler: LogHandler) => void;
  setFilter: (namespaces: string) => void;
  setHandlers: (handlers?: (LogHandler | undefined | null)[]) => void;
  setLock: (lock: boolean) => void;
  /** When true emits a short log message for each Logger when being set up first time. */
  setDebug: (debug: boolean) => void;
  setLogLevel: (level?: LogLevel) => void;
  setFactory: (factory: (name?: string) => LoggerInterface) => void;
}
declare global {
  interface Window {
    /** Turn zeed logging on (`localStorage.zeed = filter`) and reload the page. */
    don?: (filter?: string, level?: string) => void;
    /** Turn zeed logging off and reload the page. */
    doff?: () => void;
  }
}
declare function useStringHashPool(): {
  hash: (s: string) => number;
  stringForHash: (v: number) => string | undefined;
};
type UseStringHashPool = ReturnType<typeof useStringHashPool>;
type DisposerFunction = () => any | Promise<any>;
declare global {
  interface SymbolConstructor {
    readonly dispose: unique symbol;
    readonly asyncDispose: unique symbol;
  }
}
/** A disposable entry: either a function or an object with a dispose() method. */
type DisposableEntry = DisposerFunction | {
  dispose: DisposerFunction;
};
interface UseDisposeConfig {
  name?: string;
  log?: LoggerInterface;
}
declare function useDispose(opt?: string | UseDisposeConfig | LoggerInterface): ((strictSync?: boolean) => Promise<any> | void) & {
  /** Counter that increments each time dispose has been called */
  readonly disposed: number;
  add: (obj?: DisposableEntry) => DisposerFunction | undefined;
  remove: (disposable: DisposableEntry) => Promise<void> | void;
  dispose: (strictSync?: boolean) => Promise<any> | void;
  disposeSync: () => void;
  sync: () => void;
  getSize(): number;
  isDisposed(): boolean;
  [Symbol.dispose](): void | Promise<any>;
  [Symbol.asyncDispose](): Promise<any>;
};
type UseDispose = ReturnType<typeof useDispose>;
type TimerExecFunction = () => void | Promise<void>;
/** Like useDispose but with shorthands for emitter and timers */
declare function useDisposeWithUtils(config?: string | UseDisposeConfig | LoggerInterface): ((strictSync?: boolean) => Promise<any> | void) & {
  readonly disposed: number;
  add: (obj?: DisposerFunction | {
    dispose: DisposerFunction;
  }) => DisposerFunction | undefined;
  remove: (disposable: DisposerFunction | {
    dispose: DisposerFunction;
  }) => Promise<void> | void;
  dispose: (strictSync?: boolean) => Promise<any> | void;
  disposeSync: () => void;
  sync: () => void;
  getSize(): number;
  isDisposed(): boolean;
  [Symbol.dispose](): void | Promise<any>;
  [Symbol.asyncDispose](): Promise<any>;
} & {
  timeout: (fn: TimerExecFunction, timeout?: number) => DisposerFunction;
  interval: (fn: TimerExecFunction, interval?: number) => DisposerFunction;
  intervalPause: (fn: TimerExecFunction, interval?: number) => DisposerFunction;
  on: (emitter: any, eventName: string, fn: (ev?: any) => void, ...args: any[]) => DisposerFunction;
  once: (emitter: any, eventName: string, fn: (ev?: any) => void, ...args: any[]) => DisposerFunction;
};
type UseDisposeWithUtils = ReturnType<typeof useDisposeWithUtils>;
type EmitterHandler = (...objs: any[]) => void;
declare type ListenerSignature<L> = { [E in keyof L]: (...args: any[]) => any; };
declare interface DefaultListener {
  [k: string]: (...args: any[]) => any;
}
/** Signature of the `call` proxy: same arguments as the listener, but resolves to `emit`'s boolean. */
type EmitterCaller<L> = { [E in keyof L]: L[E] extends ((...args: infer A) => any) ? (...args: A) => Promise<boolean> : never; };
interface EmitterSubscriberOptions {
  priority?: number;
}
declare class Emitter<RemoteListener extends ListenerSignature<RemoteListener> = DefaultListener, LocalListener extends ListenerSignature<LocalListener> = RemoteListener> {
  private subscribers;
  private subscribersOnAny;
  _logEmitter: LoggerInterface;
  /** RPC like emitting of events. Resolves to `emit`'s boolean, not the handler's return value — use `get` for that. */
  call: EmitterCaller<RemoteListener>;
  /**
   * Emits an event and collects the results of all subscribers.
   *
   * Handlers that throw or reject are logged and excluded from the result;
   * they never affect the other subscribers.
   *
   * @param event - The event to emit.
   * @param args - The arguments to pass to the event handlers.
   * @returns The awaited results of all subscribers in priority order, or undefined if no subscribers are present.
   */
  getAll<U extends keyof RemoteListener>(event: U, ...args: Parameters<RemoteListener[U]>): Promise<Awaited<ReturnType<RemoteListener[U]>>[] | undefined>;
  /**
   * Emits an event and returns the first subscriber's result (highest priority first).
   *
   * @param event - The event to emit.
   * @param args - The arguments to pass to the event handlers.
   * @returns The awaited result of the first successful subscriber, or undefined if none.
   */
  get<U extends keyof RemoteListener>(event: U, ...args: Parameters<RemoteListener[U]>): Promise<Awaited<ReturnType<RemoteListener[U]>> | undefined>;
  /**
   * Emits an event to all subscribers and awaits their handlers.
   *
   * @param event - The event to emit.
   * @param args - The arguments to pass to the event handlers.
   * @returns A promise that resolves to true if at least one subscriber was registered.
   */
  emit<U extends keyof RemoteListener>(event: U, ...args: Parameters<RemoteListener[U]>): Promise<boolean>;
  onAny(fn: EmitterHandler): DisposerFunction;
  on<U extends keyof LocalListener>(event: U, fn: LocalListener[U], opt?: EmitterSubscriberOptions): DisposerFunction;
  onCall(handlers: Partial<LocalListener>): DisposerFunction;
  once<U extends keyof LocalListener>(event: U, listener: LocalListener[U]): DisposerFunction;
  off<U extends keyof LocalListener>(event: U, listener: LocalListener[U]): this;
  removeAllListeners(): this;
  hasListeners(event: keyof LocalListener): boolean;
  /**
   * Releases all listeners. The Emitter holds no external resources, so this is
   * just an alias for `removeAllListeners` that aligns with the disposable style
   * used across the codebase (`useDispose`, `Channel.dispose`, `using`).
   */
  dispose(): void;
  [Symbol.dispose](): void;
  waitOn<U extends keyof LocalListener, R = Parameters<LocalListener[U]>[0]>(event: U, timeoutMS?: number): Promise<R>;
  addEventListener<U extends keyof LocalListener>(event: U, fn: LocalListener[U], opt?: EmitterSubscriberOptions): DisposerFunction;
  removeEventListener<U extends keyof LocalListener>(event: U, listener: LocalListener[U]): this;
}
declare global {
  interface ZeedGlobalContext {
    emitter?: Emitter;
  }
  /**
   * Global emitter interface for Zeed, used for cross-module event emission.
   * @category Global
   */
  interface ZeedGlobalEmitter {}
}
declare global {
  interface ZeedGlobalContext {}
}
type LogOriginalConsole = Pick<Console, 'log' | 'info' | 'warn' | 'error' | 'debug'> & {
  console: Console;
};
declare global {
  interface ZeedGlobalContext {
    originalConsole?: LogOriginalConsole;
  }
}
declare global {
  interface ZeedGlobalContext {
    logger?: any;
  }
}
/** See http://developer.mozilla.org/en-US/docs/Web/API/MessageEvent */
interface ChannelMessageEvent<T = any> {
  data: T;
  origin?: string;
  lastEventId?: string;
}
/**
 * Inspired by
 * http://developer.mozilla.org/en-US/docs/Web/API/BroadcastChannel
 * https://deno.com/deploy/docs/runtime-broadcast-channel
 */
declare abstract class Channel<T = any, ContextType = Record<string, any>> extends Emitter<{
  message: (event: ChannelMessageEvent<T>) => void;
  messageerror: (event: ChannelMessageEvent<T>) => void;
  connect: () => void;
  disconnect: () => void;
  close: () => void;
}> {
  id: string;
  context: ContextType;
  abstract isConnected?: boolean;
  abstract postMessage(data: T): void;
  dispose: ((strictSync?: boolean) => Promise<any> | void) & {
    readonly disposed: number;
    add: (obj?: DisposerFunction | {
      dispose: DisposerFunction;
    }) => DisposerFunction | undefined;
    remove: (disposable: DisposerFunction | {
      dispose: DisposerFunction;
    }) => Promise<void> | void;
    dispose: (strictSync?: boolean) => Promise<any> | void;
    disposeSync: () => void;
    sync: () => void;
    getSize(): number;
    isDisposed(): boolean;
    [Symbol.dispose](): void | Promise<any>;
    [Symbol.asyncDispose](): Promise<any>;
  };
  /** @deprecated use .dispose() */
  close(): void;
}
interface Pipe<PipeObjectData = object, PipeRawData = PipeObjectData> {
  /** Function to post raw message */
  post: (data: PipeObjectData) => Promise<void> | void;
  /** Listener to receive raw message */
  on: (fn: (data: PipeObjectData) => Promise<void> | void) => void;
  /** Custom function to serialize data */
  serialize?: (data: PipeObjectData) => Promise<PipeRawData> | PipeRawData;
  /** Custom function to deserialize data */
  deserialize?: (data: PipeRawData) => Promise<PipeObjectData> | PipeObjectData;
}
type ArgumentsType<T> = T extends ((...args: infer A) => any) ? A : never;
type ReturnType$1<T> = T extends ((...args: any) => infer R) ? R : never;
interface RPCOptionsBasic extends Pipe {
  /** No return values expected */
  onlyEvents?: boolean;
  /** Maximum timeout for waiting for response, in milliseconds */
  timeout?: number;
  /** Custom logger */
  log?: LoggerInterface;
  /** Custom error handler */
  onError?: (error: Error, functionName: string, args: any[]) => boolean | void;
  /** Custom error handler for timeouts */
  onTimeoutError?: (functionName: string, args: any[]) => boolean | void;
  /** Throw execptions. Default: true */
  exceptions?: boolean;
  /**  */
  stringHashPool?: UseStringHashPool;
}
interface RPCFn<T> {
  /** Call the remote function and wait for the result. */
  (...args: ArgumentsType<T>): Promise<Awaited<ReturnType$1<T>>>;
  /** Send event without asking for response */
  asEvent: (...args: ArgumentsType<T>) => void;
}
type RPCReturn<RemoteFunctions> = { [K in keyof RemoteFunctions]: RPCFn<RemoteFunctions[K]>; };
declare function useRPCHub(options: RPCOptionsBasic): <LocalFunctions, RemoteFunctions = LocalFunctions>(additionalFunctions?: LocalFunctions, additionalEventNames?: string[]) => RPCReturn<RemoteFunctions>;
type UseRPCHubType = ReturnType$1<typeof useRPCHub>;
/**
 * Message for schema validation results.
 *
 * `path` is an array of property keys (Standard-Schema V1 shape), e.g.
 * `['user', 'tags', 2, 'name']`. The legacy dotted string was replaced
 * to align the parse-path with the `validate()` path.
 *
 * @category Schema
 */
interface SchemaValidateMessage {
  path: PropertyKey[];
  message: string;
  type: string;
  valid: boolean;
}
/**
 * Options accepted by {@link schemaParseObject} and {@link schemaValidateObject}.
 * @category Schema
 */
interface SchemaParseOptions {
  /** Property-key path used to scope messages during recursion. */
  path?: PropertyKey[];
  /** Collector for validation/parse messages; defaults to an internal array. */
  messages?: SchemaValidateMessage[];
  /** Whether to allow extra properties not defined in the schema. */
  allowExtra?: boolean;
  /** If true, declared defaults are not applied for missing values. */
  skipDefault?: boolean;
}
/** The Standard Schema interface. */
interface StandardSchemaV1<Input = unknown, Output = Input> {
  /** The Standard Schema properties. */
  readonly '~standard': StandardSchemaV1.Props<Input, Output>;
}
declare namespace StandardSchemaV1 {
  /** The Standard Schema properties interface. */
  interface Props<Input = unknown, Output = Input> {
    /** The version number of the standard. */
    readonly version: 1;
    /** The vendor name of the schema library. */
    readonly vendor: string;
    /** Validates unknown input values. */
    readonly validate: (value: unknown) => Result<Output> | Promise<Result<Output>>;
    /** Inferred types associated with the schema. */
    readonly types?: Types<Input, Output> | undefined;
  }
  /** The result interface of the validate function. */
  type Result<Output> = SuccessResult<Output> | FailureResult;
  /** The result interface if validation succeeds. */
  interface SuccessResult<Output> {
    /** The typed output value. */
    readonly value: Output;
    /** The non-existent issues. */
    readonly issues?: undefined;
  }
  /** The result interface if validation fails. */
  interface FailureResult {
    /** The issues of failed validation. */
    readonly issues: ReadonlyArray<Issue>;
  }
  /** The issue interface of the failure output. */
  interface Issue {
    /** The error message of the issue. */
    readonly message: string;
    /** The path of the issue, if any. */
    readonly path?: ReadonlyArray<PropertyKey | PathSegment> | undefined;
  }
  /** The path segment interface of the issue. */
  interface PathSegment {
    /** The key representing a path segment. */
    readonly key: PropertyKey;
  }
  /** The Standard Schema types interface. */
  interface Types<Input = unknown, Output = Input> {
    /** The input type of the schema. */
    readonly input: Input;
    /** The output type of the schema. */
    readonly output: Output;
  }
  /** Infers the input type of a Standard Schema. */
  type InferInput<Schema extends StandardSchemaV1> = NonNullable<Schema['~standard']['types']>['input'];
  /** Infers the output type of a Standard Schema. */
  type InferOutput<Schema extends StandardSchemaV1> = NonNullable<Schema['~standard']['types']>['output'];
}
/**
 * Metadata interface for type descriptions and additional properties
 */
interface TypeMeta {
  desc?: string;
}
/**
 * Context passed as the second argument to a `.transform(fn)` callback.
 *
 * Lets a transform report a soft failure without throwing — the return
 * value is discarded and the surrounding parse continues. Mirrors Zod's
 * `ctx.addIssue` / `z.NEVER` pattern, simplified.
 *
 * @category Schema
 */
interface SchemaTransformContext {
  /** Append an issue. Message-only form is sugar for `{ message }`. */
  addIssue: (issue: string | {
    message: string;
    path?: PropertyKey[];
  }) => void;
}
/**
 * Core Type class for schema validation and type inference
 * Implements StandardSchemaV1 for cross-library compatibility
 */
declare class Type<T = unknown> {
  readonly type: string;
  _default?: any;
  _optional?: boolean;
  _meta?: TypeMeta;
  _check?: (obj: any) => boolean;
  _object?: any;
  _type?: any;
  _union?: any;
  _enumValues?: any;
  _args?: any;
  _ret?: any;
  _info?: any;
  _transform?: (value: any, ctx: SchemaTransformContext) => any;
  constructor(name: string, options?: Partial<Type<T>>);
  /**
   * Standard Schema V1 compliance property
   * Provides a standard interface for validation and type inference
   */
  get '~standard'(): StandardSchemaV1.Props<T, T>;
  /**
   * Validation method for standard-schema compliance.
   *
   * On success, `value` carries the **output**: defaults are filled in,
   * `.transform()` callbacks are applied (also on nested properties and
   * items), and an explicit `null` on an optional field becomes `undefined`.
   * Extra object properties are passed through untouched.
   *
   * The return type is intentionally looser than `StandardSchemaV1.Result<T>`
   * (both keys accessible without narrowing); the `~standard` getter casts it.
   */
  validate(value: unknown): {
    value?: T;
    issues?: ReadonlyArray<StandardSchemaV1.Issue>;
  };
  /**
   * Run `_transform` for the `validate()` path with `ctx.addIssue` support.
   * - `ctx.addIssue(...)` calls become Standard-Schema issues; if any were
   *   raised, the return value is discarded and the result is `{ issues }`.
   * - A `throw` is caught and reported as a `Transform threw: ...` issue.
   */
  private _applyTransformValidate;
  /**
   * Parses and coerces `value` against this schema (Zod-aligned).
   * Wraps {@link safeParse}; throws on **any** issue, including per-field
   * problems that `safeParse` would report as a partial success.
   * Use `safeParse(schema, value)` for non-throwing, partial results.
   */
  parse(value?: unknown, opt?: Omit<SchemaParseOptions, 'messages'>): T;
  /**
   * Creates a copy of the type with new properties merged.
   * Spread-copies all own fields so newly added `_x` fields are never lost.
   */
  private _cloneWithProps;
  /**
   * Attaches a transformation applied after primitive coercion / validation.
   * The transform may change the output type (`Type<T>` → `Type<U>`),
   * mirroring Zod's `.transform()`. Chaining stacks transforms in order.
   *
   * Note: `value` is typed `any` to keep `Type<X>` covariantly assignable
   * (callers in `useDatabase`, `record`, etc. rely on `Type<unknown>` being
   * a supertype of `Type<{...}>`). Add an explicit annotation on the callback
   * (`fn: (s: string) => …`) if you want the input type checked.
   */
  transform<U>(fn: (value: any, ctx: SchemaTransformContext) => U): Type<U>;
  /**
   * Marks the type as optional, meaning it can be undefined
   * This is useful for properties that are not required.
   */
  optional(): Type<T | undefined>;
  /**
   * Sets a default value for the type, which will be used if the value is not provided
   * The default value can be a function that receives the schema as argument, or a static value.
   *
   * Note: the callback's `schema` parameter is typed `any` instead of `this` —
   * a `this`-typed callback parameter makes `Type<T>` invariant in `T`, and
   * `Type<unknown>` must stay assignable from `Type<{...}>` (see `transform()`).
   */
  default(value: T | ((schema?: any) => T)): Type<T>;
  /**
   * Props / Metadata for the type, like description or other properties.
   * Merges into existing meta — chaining `.meta({ a: 1 }).meta({ b: 2 })`
   * yields `{ a: 1, b: 2 }`. To clear a key, set it to `undefined`.
   */
  meta(meta: TypeMeta): Type<T>;
  /**
   * Sets the `desc` property for the type, which is a human-readable description
   */
  describe(msg: string): Type<T>;
  /**
   * Extends the type with an object, merging the properties
   */
  extend<O>(obj: O): Type<Omit<T, keyof TypeObject<O>> & TypeObject<O>>;
  /**
   * Picks certain keys from an object schema
   */
  pick<K extends keyof T>(keys: Record<K, true>): Type<Pick<T, K>>;
  /**
   * Omits certain keys from an object schema
   */
  omit<K extends keyof T>(keys: Record<K, true>): Type<Omit<T, K>>;
  /**
   * Helper method to modify object properties with a transformation function
   */
  private _transformObjectProperties;
  /**
   * Makes some or all properties of an object schema optional
   */
  partial(): Type<Partial<T>>;
  partial<K extends keyof T>(keys: Record<K, true>): Type<Partial<Pick<T, K>> & Omit<T, K>>;
  /**
   * Makes some or all properties of an object schema required
   */
  required(): Type<Required<T>>;
  required<K extends keyof T>(keys: Record<K, true>): Type<Required<Pick<T, K>> & Omit<T, K>>;
  /**
   * Helper method to clone a type with optional flag
   */
  private static _cloneTypeWithOptional;
}
/**
 * Type inference utility for extracting the TypeScript type from a schema Type
 */
type Infer<T> = T extends Type<infer TT> ? TT : never;
/**
 * Creates a string type validator
 */
declare function string(): Type<string>;
/**
 * Creates a number type validator
 */
declare function number(): Type<number>;
/**
 * Creates an integer type validator
 */
declare function int(): Type<number>;
/**
 * Creates a boolean type validator
 */
declare function boolean(): Type<boolean>;
/**
 * Creates a none type validator (undefined | null)
 * Like undefined | null in TS and nil in Swift
 */
declare function none(): Type<undefined>;
/**
 * Creates an any type validator that accepts any non-null value
 */
declare function any<T = any>(): Type<T>;
declare const float: typeof number;
declare const double: typeof number;
declare const real: typeof number;
/**
 * Utility type to make object properties optional if their value type includes undefined.
 * @category Schema
 */
type TypeObjectFixOptional<T> = { [K in keyof T as undefined extends T[K] ? K : never]?: T[K] & {}; } & { [K in keyof T as undefined extends T[K] ? never : K]: T[K] & {}; };
/**
 * Utility type for pretty-printing object types
 */
type TypeObjectPretty<V> = Extract<{ [K in keyof V]: V[K]; }, unknown>;
/**
 * Main object type utility
 */
type TypeObject<T> = TypeObjectPretty<TypeObjectFixOptional<{ [K in keyof T]: Infer<T[K]>; }>>;
/**
 * Creates an object type validator with specified properties
 */
declare function object<T>(tobj: T): Type<TypeObject<T>>;
/**
 * Creates a record type validator (object with string keys and uniform value type)
 */
declare function record<T extends Type>(valueType: T): Type<Record<string, Infer<T>>>;
/**
 * Utility type for union of types.
 * @category Schema
 */
type TypeUnion<T extends Type<any>[]> = { [K in keyof T]: T[K] extends Type<infer U> ? U : never; }[number];
/**
 * Creates a union type validator (like `string | number | boolean`)
 */
declare function union<T extends Type<any>[]>(options: T): Type<TypeUnion<T>>;
/**
 * Utility type for literal types.
 * @category Schema
 */
type TypeLiterals = string | number | bigint | boolean;
/**
 * Creates a literal value validator
 */
declare function literal<T extends TypeLiterals>(value: T): Type<T>;
/**
 * Creates a string literal union validator (like `"a" | "b" | "c"`)
 */
declare function stringLiterals<const T extends readonly string[]>(values: T): Type<T[number]>;
/**
 * Utility type for tuple types.
 * @category Schema
 */
type TypeTuple<T extends readonly Type[]> = { -readonly [K in keyof T]: T[K] extends Type<infer U> ? U : never; };
/**
 * Creates a tuple type validator with fixed length and types e.g. [string, number, boolean]
 */
declare function tuple<const T extends readonly Type[]>(items: T): Type<TypeTuple<T>>;
/**
 * Creates an array type validator for a specific item type
 */
declare function array<T>(itemType: Type<T>): Type<T[]>;
/**
 * Creates a regular function type validator
 */
declare function func<TypeFuncArgs extends [Type<unknown>, ...Type<any>[]] | [], TypeFuncRet = Type, T = (...args: TypeTuple<TypeFuncArgs>) => Infer<TypeFuncRet>>(args: TypeFuncArgs, ret: TypeFuncRet): Type<T>;
/**
 * Creates an RPC function type validator that takes one argument and returns a promise
 */
declare function rpc<TypeRpcInfo extends Type<unknown> | undefined = undefined, TypeRpcRet extends Type<unknown> = Type<void>, T = TypeRpcInfo extends undefined ? () => Infer<TypeRpcRet> : (info: Infer<TypeRpcInfo>) => Infer<TypeRpcRet> | Promise<Infer<TypeRpcRet>>>(info?: TypeRpcInfo, ret?: TypeRpcRet): Type<T>;
interface TypeMeta {
  swiftName?: string;
  swiftProtocol?: string;
  swiftDesc?: string;
  swiftDefault?: string;
}
interface TypeMeta {
  argShort?: string;
  argDesc?: string;
}
interface TypeMeta {
  envDesc?: string;
  envPrivate?: boolean;
  envSkip?: boolean;
}
/** A named media stream of a peer, see `stream-names` */
interface PeerStream {
  name: string;
  stream: MediaStream;
}
/**
 * Limits for the encoding of one local stream towards one peer, applied via
 * `RTCRtpSender.setParameters` without renegotiation. Absent fields mean no
 * limit.
 */
interface SendParameters {
  /** Video only, `>= 1` */
  scaleResolutionDownBy?: number;
  /** Bits per second */
  maxBitrate?: number;
  /** Video only */
  maxFramerate?: number;
  /**
   * Video only: codecs to prefer, as mime types, best first (e.g.
   * `video/AV1`). Others stay possible behind them, so every receiver still
   * finds one it can decode. Set by the stream's owner (`setSendDefaults`),
   * not by receivers.
   */
  codecs?: string[];
}
/**
 * What the browser reports about one RTP stream of a track, for diagnostics.
 * Counters only: rates come from two readings (`bytes`, `timestamp`).
 */
interface TrackStats {
  /** Stats id, the same RTP stream reads the same over several peers (LiveKit) */
  id: string;
  direction: 'in' | 'out';
  /** Mime type, e.g. `video/AV1` */
  codec?: string;
  width?: number;
  height?: number;
  framesPerSecond?: number;
  /** Sent or received so far */
  bytes: number;
  /** Milliseconds */
  timestamp: number;
  /** Encoder or decoder the browser picked, e.g. `libaom`, `VideoToolbox` (Chromium only) */
  implementation?: string;
  /** Hardware encoder or decoder (Chromium only) */
  powerEfficient?: boolean;
  /** Why the encoder sends less than asked: `bandwidth`, `cpu`, `none`, ... */
  qualityLimitationReason?: string;
  /** SVC layers, e.g. `L1T3` */
  scalabilityMode?: string;
  /** Simulcast layer */
  rid?: string;
  /** Path of the connection carrying it, see `ConnectionRoute` */
  route?: ConnectionRoute;
  /** Through a media server (LiveKit): `route` is the way to the server, not to the peer */
  sfu?: boolean;
  /**
   * Received audio: about how long its sound takes from the sender to the
   * playout here, ms - half the round trip of the connection plus the
   * average time in the jitter buffer. Through a media server only the own
   * leg to it is known (`sfu`).
   */
  latencyMs?: number;
}
/**
 * The path a direct connection takes: `local` both ends on the same network,
 * `direct` straight between the two (through NAT, found via STUN), `relay`
 * through a TURN server (on at least one end).
 */
type ConnectionRoute = 'local' | 'direct' | 'relay';
/** Events of a `RoomVisitor` */
interface RoomVisitorEvents {
  peerReady: () => void;
  peerSignal: (data: any) => void;
  peerStream: (stream?: MediaStream, name?: string) => void;
  peerDataChannel: (channel: RTCDataChannel) => void;
  peerError: (msg: any) => void;
  peerClose: () => void;
}
/**
 * A remote participant and the encrypted peer connection to them. For own
 * data exchange use `getRpc` or `getDataChannel` with a label prefixed by
 * the plugin name - never open other paths to peers.
 */
interface RoomVisitor extends Emitter<RoomVisitorEvents> {
  /** Chosen by the peer for the whole room session, stable across signaling reconnects. */
  readonly peerId: string;
  /** Shall we initiate connections? */
  readonly initiator: boolean;
  /**
   * Connected through a media server (LiveKit), not directly: there are no
   * `RTCDataChannel`s (`createDataChannel` returns `undefined`), data goes
   * over `getDataChannel`. Absent for direct connections.
   */
  readonly sfu?: boolean;
  /** Close it all */
  close: () => Promise<void>;
  /** WebRTC negotiation channel */
  signal: (data: Uint8Array) => void;
  /**
   * Main stream
   * @deprecated use ???
   */
  readonly stream?: MediaStream;
  /** Vue reactive remote streams */
  readonly streamsRemote: Record<string, PeerStream>;
  /** Set local media stream */
  setStreamLocal: (stream?: MediaStream, name?: string) => void;
  dispose: UseDispose;
  /** Typed RPC with this peer over an encrypted data channel named `label` */
  getRpc: <LocalFunctions>(label: string, functions: LocalFunctions) => RPCReturn<LocalFunctions>;
  /** Raw message channel with this peer, encrypted, named `label` */
  getDataChannel: (label: string) => Channel;
  /**
   * Direct connection in a room with an extra end-to-end layer on its data
   * (a quantum-safe room): whoever sends over an `RTCDataChannel` of its own
   * (`createDataChannel`) passes every payload through it, on top of its own
   * encryption - `label` names the use. `getRpc`/`getDataChannel` do so
   * themselves. Absent otherwise.
   */
  readonly dataLayer?: {
    encrypt: (label: string, data: Uint8Array) => Promise<Uint8Array>;
    decrypt: (label: string, data: Uint8Array) => Promise<Uint8Array>;
  };
  createDataChannel: (label: string, options?: RTCDataChannelInit) => RTCDataChannel | undefined;
  setStream: (stream?: MediaStream, name?: string) => void;
  /**
   * Limit how the local stream `name` is encoded for this peer only; `null`
   * removes all limits. Kept across stream and device changes. Absent for
   * transports that adapt on their own (LiveKit).
   */
  setSendParameters?: (name: string, kind: 'audio' | 'video', params: SendParameters | null) => Promise<void>;
  /**
   * Six emoji both participants can compare out loud: equal on both ends
   * unless someone sits between the two browsers. Direct connections derive
   * it from the certificates, LiveKit from the public keys of its key
   * exchange. `undefined` while not connected.
   */
  getSafetyCode?: () => Promise<string[] | undefined>;
  /**
   * How the direct connection to this peer runs right now. `undefined`
   * while not connected or when the browser reports no candidates, absent
   * for transports without a direct connection (LiveKit).
   */
  getConnectionRoute?: () => Promise<ConnectionRoute | undefined>;
  /**
   * Diagnostics of the RTP streams carrying `track` to or from this peer:
   * a received track of theirs, or a local track we send them. `undefined`
   * while not connected or when the transport cannot tell.
   */
  getTrackStats?: (track: MediaStreamTrack) => Promise<TrackStats[] | undefined>;
}
/** Admission state of the local participant */
type RoomState = 'admin' | 'pending' | 'rejected' | 'accepted' | 'error';
/**
 * Why the peers inside a room refused us (`RoomState` `rejected`), if they
 * said: `outdated` - our version is too old for them, `clock` - our join
 * message was out of their time window (a device clock is off). Only told
 * to a joiner whose message decrypted, i.e. who knows the room secret.
 */
type RoomRejectReason = 'outdated' | 'clock';
/** Events of a `Room`: `room.on('roomVisitorReady', visitor => ...)` */
interface RoomEvents {
  /** Joined the room on the server */
  roomDidJoin: () => void;
  /** State of room changed, with the reason if the peers refused us */
  roomStateUpdate: (state: RoomState, reason?: RoomRejectReason) => void;
  /** A remote peer is connected and ready to receive data */
  roomVisitorReady: (visitor: RoomVisitor) => void;
  /** Removed remote visitor */
  roomVisitorLeaves: (visitor: RoomVisitor) => void;
  /** Properties changed like streams */
  roomVisitorUpdate: (visitor: RoomVisitor) => void;
  /**
   * A peer of an older protocol version is in the room or tried to join:
   * it is not connected (it has to reload or update).
   */
  roomPeerOutdated: (peerId: string) => void;
  /**
   * We refused a peer's join because its message was outside the time
   * window: `offsetMs` is how far its clock is ahead of ours (negative:
   * behind). Whose clock is off, ours or its, tells `serverClockOffset`.
   */
  roomPeerClockOff: (peerId: string, offsetMs: number) => void;
}
/**
 * How peers find each other: `server` through the signaling server
 * (room), `direct` without any server (the optional `direct` plugin).
 */
type RoomSignaling = 'server' | 'direct';
/**
 * What a room is meant for, chosen by whoever creates the link and carried in
 * its fragment (`parseRoomFragment`): `video` (default) is a call - camera
 * and microphone start as each participant last switched them in this room,
 * else as last chosen in the lobby -, `chat`
 * is text only: no permission is asked, there is no lobby and no media.
 */
type RoomMode = 'video' | 'chat';
interface RoomEnterOptions {
  /** Default `server` */
  signaling?: RoomSignaling;
  /** Default `video` */
  mode?: RoomMode;
  /**
   * The peer id we had before an update reload. Peer ids are derived from the
   * participant's key (self-certifying), so this only resumes the id if this
   * tab still holds that key; otherwise the room starts with a new one.
   */
  peerId?: string;
}
/** The room the local participant is in (`state.room`), an emitter of `RoomEvents` */
interface Room extends Emitter<RoomEvents> {
  /** Room name as in the link. Never send it to the server, use `serverId` */
  readonly name: string;
  /** Room password, part of the end-to-end key. Never send it anywhere */
  secret: string;
  /**
   * Our own peer id for the whole room session, derived from the key of this
   * tab (`peerIdFromPublicKey`): whoever signs with that key is this peer.
   */
  readonly peerLocalId?: string;
  /**
   * Sign `entry` in `scope` with the key of this participant (the one its
   * peer id is derived from), see `signEntry` in the SDK. Plugins use
   * `SyncedObject.signEntry`/`signValue` instead, which build the scope.
   * Optional: missing in Briefing before 2026-10-30.
   */
  signEntry?: (scope: string, entry: Record<string, unknown>) => Promise<string>;
  /**
   * The opaque id the server knows this room by, derived from name and
   * secret (by the `room` plugin). Set once joined. Plugins that
   * address the room on the server use this, never the name.
   */
  readonly serverId?: string;
  /** `direct`: there is no server - `rpcHubServer` calls fail, `serverId` is unset. Absent means `server`. */
  readonly signaling?: RoomSignaling;
  /** Communication with the server. Plugins may define their own RPCs using this hub. */
  readonly rpcHubServer: UseRPCHubType;
  /** What the room is meant for, part of `url()`. Absent means `video`. */
  readonly mode?: RoomMode;
  /** Public URL to open the room */
  url: () => string;
  /** Internal: join on the server */
  join: () => void;
  /** Call `fn` for every connected remote peer */
  forEachVisitor: (fn: (visitor: RoomVisitor) => void) => void;
  /**
   * Bytes sent and received so far over all media connections of this room
   * (counters only grow; rates come from two calls). Optional: transports
   * without it show no traffic.
   */
  getTraffic?: () => Promise<RoomTraffic>;
  /**
   * How the connection to a media server (LiveKit) runs, from its peer
   * connections (see `ConnectionRoute`): `relay` if one of them goes through
   * a TURN server. `undefined` without a media server (direct connections,
   * see `RoomVisitor.getConnectionRoute`) or while not connected.
   */
  getServerRoute?: () => Promise<ConnectionRoute | undefined>;
  /**
   * Drop a peer and refuse it for the rest of this room session: its
   * connection is closed, its join verifications fail, its key exchange
   * messages are ignored. Peer ids are derived from a key each tab makes,
   * so this only holds against that tab - a new secret (`rotateSecret`) is
   * what keeps the person out. Optional: used by the `moderation` plugin.
   */
  denyPeer?: (peerId: string) => void | Promise<void>;
  /**
   * Move the whole call to a new secret without hanging up: the room key
   * and the server's room id change, existing direct connections stay.
   * Peers not in `keep` are dropped. Resolves `false` where the transport
   * cannot do it (it then changes nothing). Optional: mesh only for now.
   */
  rotateSecret?: (secret: string, keep?: string[]) => Promise<boolean>;
  /**
   * Stop (`true`) or resume receiving the sound of a peer, to save bandwidth
   * while it is not played anyway (muted by a moderator, a viewer). Optional:
   * where the transport cannot (mesh), the sound still arrives and the
   * receivers simply do not play it. Used by the `moderation` plugin.
   */
  ignoreAudioOf?: (peerId: string, ignore: boolean) => void;
  /**
   * One packet to every participant at once, where the transport has a
   * media server that forwards it (LiveKit), instead of one per peer.
   * Plugins do not use it directly: they opt in per data channel with
   * `openDataChannel(room, { name, broadcast: true })`. Optional.
   */
  broadcast?: RoomBroadcast;
  dispose: UseDispose;
}
/**
 * Sending one packet to everybody through a media server, see
 * `Room.broadcast`. End-to-end encrypted with a key of the sender that the
 * other participants hold (derived from its media sender key): the server
 * forwards ciphertext only. Unlike pairwise data, every receiver could seal
 * a packet under that key too - only the server, together with one of them,
 * could pass it off as the sender's. Whoever needs more signs the content
 * (`PeerDataChannelOptions.broadcast`).
 */
interface RoomBroadcast {
  /** Whether `send` reaches everybody with one packet right now (it may change during the session) */
  available: () => boolean;
  /**
   * Sends `data` (any size, split as needed) to every participant under
   * `topic`. Resolves `false` if it could not be sent (not available, not
   * connected).
   */
  send: (topic: string, data: Uint8Array) => Promise<boolean>;
  /**
   * Packets of `topic` from other participants, decrypted, in the order
   * each one sent them. Packets sealed before we could hold the sender's
   * key (sent before we joined) are dropped.
   */
  on: (topic: string, fn: (peerId: string, data: Uint8Array) => void) => DisposerFunction;
}
interface RoomTraffic {
  bytesSent: number;
  bytesReceived: number;
}
interface RoomManager {
  roomUrl: () => string | undefined;
  roomEnter: (name: string, secret?: string, options?: RoomEnterOptions) => Promise<void>;
  roomLeave: () => Promise<void>;
}
/** Events of a `PeerDataChannel` */
interface PeerDataChannelEvents {
  /** The channel to this visitor is open, frames can be sent */
  dataVisitorEnters: (visitor: RoomVisitor) => void;
  /** The channel to this visitor closed (visitor left or channel dropped) */
  dataVisitorLeaves: (visitor: RoomVisitor) => void;
  /** A decrypted frame, delivered in order and one at a time per visitor */
  dataFrame: (visitor: RoomVisitor, frame: Uint8Array) => void | Promise<void>;
}
/**
 * An end-to-end encrypted data channel to every participant of the room,
 * carrying frames: small binary messages (below 64 KB) whose format belongs
 * to the plugin. Sending waits while a peer's buffer is full, frames arrive
 * in order. Open it with `state.openDataChannel(room, { name })`.
 */
interface PeerDataChannel {
  emitter: Emitter<PeerDataChannelEvents>;
  /** Sends one frame; `false` if there is no open channel to the visitor (the frame is dropped) */
  send: (visitor: RoomVisitor, frame: Uint8Array) => Promise<boolean>;
  /**
   * Sends one frame to every visitor with an open channel. With `broadcast`
   * on and a media server carrying the call, one packet for all.
   */
  sendAll: (frame: Uint8Array) => Promise<void>;
  /**
   * Whether `sendAll` goes out as one packet for everybody right now (opted
   * in with `broadcast` and the call runs through a media server). Then
   * every participant receives what `sendAll` sends, not only those who
   * asked - e.g. `setupFileTransport` serves a range once for all.
   * Optional: missing in Briefing before 2026-10-31.
   */
  broadcasting?: () => boolean;
  /** Visitors with an open channel */
  visitors: () => RoomVisitor[];
  /** The peer broke the protocol: drop the channel to it */
  closeVisitor: (visitor: RoomVisitor, reason: string, err?: unknown) => void;
  dispose: UseDisposeWithUtils;
}
interface PeerDataChannelOptions {
  /** The plugin name: keeps channels of plugins apart */
  name: string;
  /**
   * Opt-in: when the call runs through a media server (LiveKit), `sendAll`
   * sends one packet that the server hands to everybody, instead of one per
   * participant. Worth it for what everybody needs anyway - realtime state
   * like a pointer, or the same file for all (photos shown on the stage, a
   * video watched together). Not for what only some want: everybody
   * downloads every broadcast. `send` to one visitor stays pairwise.
   *
   * `sign` (default `true`): every broadcast frame carries the sender's
   * signature (its peer key), checked by the receivers. Without it a
   * receiver could, together with the media server, pass off a frame as
   * another participant's. Switch it off only for fleeting high-rate
   * frames whose forgery does no harm (pointer positions, reactions).
   */
  broadcast?: boolean | {
    sign?: boolean;
  };
}
/** Opens a `PeerDataChannel` in `room`, see `PeerDataChannelOptions` */
type OpenPeerDataChannel = (room: Room, opt: PeerDataChannelOptions) => PeerDataChannel;
declare global {
  interface AppState {
    /**
     * Opens an encrypted data channel to every peer of a room, see
     * `PeerDataChannel`. Provided by the app; dispose the channel when the
     * room is left.
     */
    openDataChannel?: OpenPeerDataChannel;
  }
}
/**
 * How large a remote video is rendered on this device. A renderer reports
 * every change and `visible: false` when it stops showing the video (also on
 * unmount): the stream is then only sent at a minimal level.
 */
interface VideoView {
  /** Identifies one rendering place, the same stream may be shown more than once */
  viewId: string;
  peerId: string;
  streamName: string;
  visible: boolean;
  /** Box size in CSS pixels */
  width?: number;
  height?: number;
  /** Size of the received frames, for the aspect ratio */
  sourceWidth?: number;
  sourceHeight?: number;
  /** `cover` crops to fill the box, `contain` letterboxes */
  fit?: 'cover' | 'contain';
  /**
   * Shown outside the page, e.g. in a picture-in-picture window: still seen
   * while the page itself is hidden
   */
  detached?: boolean;
}
declare global {
  /**
   * Events on the app-wide bus (`ctx.on(...)`, `ctx.emitter.emit(...)`).
   * Plugins add their own from their `_types.ts`, prefixed with the plugin
   * name to avoid clashes:
   *
   * ```ts
   * declare global {
   *   interface AppEmitterFunctions {
   *     myPluginDidSomething: (info: { id: string }) => void
   *   }
   * }
   * ```
   *
   * A listener may return a value; `await ctx.emitter.get('event', ...)`
   * resolves with the first one.
   */
  interface AppEmitterFunctions {
    /** Before the Vue app is mounted; the core registers router, i18n and similar here. For experts only */
    appWillMount: (app: App) => void;
    /** The `room` is initialized but not yet joined or connected. When in doubt use `appDidEnterRoom` */
    appWillEnterRoom: (info: {
      name: string;
      room: Room;
      dispose: UseDisposeWithUtils;
    }) => void;
    /** The room is set up: the place to start room related work (sync, data channels, RPC). `dispose` ends with the room */
    appDidEnterRoom: (info: {
      name: string;
      room: Room;
      dispose: UseDisposeWithUtils;
    }) => void;
    /** Before the room is left and disposed: last chance to clean up `room` related state. Counterpart to `appDidEnterRoom` */
    appWillLeaveRoom: (info: {
      name: string;
    }) => void;
    /**
     * Request ICE server configuration for TURN/STUN.
     * Listener should provide ICE config via the event object.
     */
    appGetIceConfig: () => Promise<RTCConfiguration>;
    /** You want to send out a stream with video and audio? Then emit this one.  */
    appSetMediaStream: (stream: MediaStream | undefined, name?: string) => void;
    /**
     * Someone asks to end the local stream `name` (e.g. the close button on its
     * stage tile). The plugin that owns it stops capturing and emits
     * `appSetMediaStream(undefined, name)`; nobody listening means nothing happens.
     */
    appStopMediaStream: (name: string) => void;
    /**
     * A remote video is shown (or no longer shown) on this device. Renderers
     * like `stage` report every tile, the `video-adapt` plugin turns that
     * into per-peer send hints. Nobody listening is fine: then every peer
     * keeps sending at full quality.
     */
    appReportVideoView: (view: VideoView) => void;
    /**
     * The highest frame rate the receivers currently take of the local
     * stream `name`, from their send hints (`video-adapt`): e.g. 15 when
     * everybody shows the camera as a thumbnail. `undefined` = no limit
     * known, someone takes the full rate. A plugin that processes the
     * camera (`background`) may then work at that rate instead of the
     * camera's. Emitted on change only; nobody emitting means no limit.
     */
    appVideoSendFramerate: (name: string, maxFramerate: number | undefined) => void;
    /** Internal: i18n changes */
    i18nEvent: (info: any) => void;
  }
}
/** The typed app-wide event bus, see `AppEmitterFunctions` */
type AppEmitter = Emitter<AppEmitterFunctions>;
/** Which local tracks to start */
interface MediaStartOptions {
  audio?: boolean;
  video?: boolean;
}
/** A processed copy of the camera, see `VideoProcessor` */
interface ProcessedVideoTrack {
  /** Sent instead of the camera's track */
  track: MediaStreamTrack;
  /** Stops `track` and frees everything behind it; the camera's track stays */
  dispose: () => void;
}
/**
 * Turns the camera's track into the track that is sent (background effects,
 * filters). Called for every new camera track and whenever the processor is
 * set again. Resolve `undefined` to send the camera as it is (not possible
 * here, not ready yet - set the processor again once it is). Call
 * `fail()` when a running copy breaks: the camera's track is sent again
 * until the processor is set anew. Mute and unmute reach the copy too.
 */
type VideoProcessor = (camera: MediaStreamTrack, context: {
  fail: () => void;
}) => Promise<ProcessedVideoTrack | undefined>;
/** How the camera is opened while a `VideoProcessor` is set */
interface VideoProcessorOptions {
  /**
   * Ask the camera for at most this many rows while the processor is set,
   * when the processor makes no use of more (a background effect sends at
   * most 720p). The chosen quality and the operator's limit still apply
   * below it; removing the processor restores the chosen quality.
   */
  maxCaptureHeight?: number;
}
/** Controls the local camera and microphone (`state.media.manager`) */
interface MediaManager {
  /** Acquire what is asked for (default both); tracks already running are kept. */
  start: (options?: MediaStartOptions) => Promise<void>;
  stop: () => Promise<void>;
  /** Stop one kind of track (camera light off), unlike muting it */
  stopAudio: () => Promise<void>;
  stopVideo: () => Promise<void>;
  chooseVideoDevice: (deviceId: string) => Promise<void>;
  chooseAudioDevice: (deviceId: string) => Promise<void>;
  /** Unmuting without a track (joined without it) acquires one */
  setAudioMute: (mute: boolean) => Promise<void>;
  setVideoMute: (mute: boolean) => Promise<void>;
  /**
   * Ask for the permission to list the devices of a kind by name, without
   * switching anything on (browsers name devices only once allowed). Resolves
   * whether it was granted.
   */
  requestDeviceAccess?: (kind: 'audio' | 'video') => Promise<boolean>;
  /**
   * Process the camera before it is sent, see `VideoProcessor`; `undefined`
   * removes it. One processor at a time, the last one set wins. Setting the
   * same function again applies it anew (e.g. after its options changed).
   * `options` (optional, ignored before 2026-12-04) may cap the camera
   * while the processor is set, see `VideoProcessorOptions`.
   */
  setVideoProcessor?: (processor?: VideoProcessor, options?: VideoProcessorOptions) => Promise<void>;
  /**
   * Capture the camera with at most `limit` (rows, frames per second) while
   * it is set under `key`; `undefined` removes it. Several keys may hold a
   * limit at once, the strictest one applies, never above the chosen
   * quality. A running camera takes a change at once, without being opened
   * again. Missing before 2026-12-11.
   */
  setCaptureLimit?: (key: string, limit?: {
    maxHeight?: number;
    maxFrameRate?: number;
  }) => Promise<void>;
  /**
   * A second track of the microphone in use, without the browser's
   * processing (no echo cancellation, noise suppression or automatic gain),
   * e.g. for a lossless recording with headphones. The caller stops it.
   * `undefined` where that is not possible - on iPhone and iPad a second
   * microphone stream would silence the call's.
   */
  openUnprocessedAudio?: () => Promise<MediaStreamTrack | undefined>;
  /**
   * Send the call's own microphone without the browser's processing (and
   * without noise suppression) while `on`, e.g. for a lossless recording
   * where a second stream is not possible (iPhone, iPad). Everybody hears
   * it so: meant for headphones. The microphone is opened again, same
   * device, same mute state.
   */
  setAudioUnprocessed?: (on: boolean) => Promise<void>;
  /**
   * Silence the call's own playback (every `<audio>` of the room) while
   * `muted`, e.g. while a plugin routes the others' sound elsewhere (to a
   * studio program). The elements keep playing silently, so their tracks
   * stay live for Web Audio. Not stored, off again after a reload.
   */
  setPlaybackMuted?: (muted: boolean) => void;
}
/**
 * Where a camera points: `user` at the person (front camera, webcam),
 * `environment` away from them (rear camera, macOS Desk View).
 */
type CameraFacing = 'user' | 'environment';
/** A camera or microphone, see `MediaState.devices` */
interface MediaManagerDeviceInfo {
  readonly deviceId: string;
  readonly groupId: string;
  readonly title: string;
  readonly kind: MediaDeviceKind;
  readonly label: string;
  readonly active: boolean;
  readonly muted: boolean;
  /** Cameras only, when the browser or the label tells */
  readonly facing?: CameraFacing;
}
/** Reactive state of the local camera and microphone (`state.media`) */
interface MediaState {
  /** The user's wish to see the own camera mirrored; applies only to a camera not facing `environment` */
  readonly videoFlip: boolean;
  /** Where the running camera points, `undefined` if unknown */
  readonly videoFacing?: CameraFacing;
  readonly videoMute: boolean;
  readonly audioMute: boolean;
  readonly devices: MediaManagerDeviceInfo[];
  readonly stream?: Raw<MediaStream>;
  readonly manager?: Raw<MediaManager>;
  readonly access?: 'ok' | 'not-allowed' | 'not-available' | 'error';
  /** The call's own playback is silenced, see `MediaManager.setPlaybackMuted` */
  readonly playbackMuted?: boolean;
}
/**
 * Roles in a moderated room (plugin `moderation`). `moderator`: holds the
 * room's moderator key; `presenter`: may share (screens, stage documents),
 * manage and edit stage documents and drive presentations (slides);
 * `participant`: the default - camera, microphone, chat, raise hand,
 * reactions and the laser pointer, but no sharing and stage documents
 * read-only; `viewer`: watches and listens, sends neither camera,
 * microphone nor screen, no laser pointer.
 */
type ModerationRole = 'moderator' | 'presenter' | 'participant' | 'viewer';
/**
 * Roles of the current room, set while the plugin `moderation` is active. A
 * role is a grant signed with the moderator key that every client checks
 * itself - the server never sees roles and cannot forge them. In an
 * unmoderated room `moderated` is `false` and everybody is a `participant`.
 */
interface ModerationApi {
  /** The room link binds a moderator key, or the room is moderated for the running session (`session`) */
  readonly moderated: boolean;
  /** Moderated for the running session only, by a key somebody made while alone in the room; it ends when the room is empty */
  readonly session?: boolean;
  /** This participant holds the moderator key */
  readonly isModerator: boolean;
  /** Own role, `participant` in an unmoderated room */
  readonly role: ModerationRole;
  /** Role of a peer, by a verified grant; `participant` without one */
  roleOf: (peerId?: string) => ModerationRole;
  /** Whether a peer may drive presentations: moderators and presenters in a moderated room, everybody otherwise */
  mayPresent: (peerId?: string) => boolean;
  /**
   * Whether a peer may share: screens and stage documents (whiteboard,
   * editors, watch together, slides, ...). Moderators and presenters in a
   * moderated room, everybody otherwise. Receivers hide screens and
   * documents of a peer that may not share.
   */
  mayShare: (peerId?: string) => boolean;
  /**
   * Whether a peer may manage and edit stage documents: close them, change
   * a synced stage layout, change their content (whiteboard, editors,
   * playback of a video watched together, ...). The same set as `mayShare`:
   * moderators and presenters in a moderated room, everybody otherwise.
   * Receivers ignore what they can attribute to a peer without it (e.g. a
   * document closed by it); content without an authenticated author is
   * protected by the UI only.
   */
  mayEdit: (peerId?: string) => boolean;
  /**
   * Whether this participant may manage and edit stage documents
   * (`mayEdit` of the own peer id). A document plugin asks this one thing
   * and shows its content read-only while it is `false`. Plugins for older
   * hosts read it as `app.state.moderation?.canEdit ?? true`: missing means
   * allowed.
   */
  readonly canEdit: boolean;
  /** Whether a peer may use the laser pointer: everybody but viewers in a moderated room, everybody otherwise. Receivers ignore pointer frames of a peer without it. */
  mayPoint: (peerId?: string) => boolean;
  /** Whether the media of a peer is to be ignored (a viewer in a moderated room) */
  ignoresMediaOf: (peerId?: string) => boolean;
  /**
   * Whether a moderator muted a peer. Receivers do not play its sound;
   * its own client keeps the microphone off. Moderators are never muted.
   */
  isMuted?: (peerId?: string) => boolean;
  /**
   * Whether the sound of a peer is not to be played: a viewer
   * (`ignoresMediaOf`) or muted by a moderator (`isMuted`). Every plugin
   * that plays sound of other participants checks this.
   */
  ignoresAudioOf?: (peerId?: string) => boolean;
  /**
   * A moderator muted this participant: the microphone stays off and may not
   * be switched on (button, shortcut, push-to-talk) until a moderator lifts
   * it. Lifting never switches the microphone on.
   */
  readonly micLocked?: boolean;
}
declare global {
  interface AppState {
    /** Roles of moderated rooms, set while the plugin `moderation` is active */
    moderation?: ModerationApi;
  }
}
/** What a participant currently sends; `false` = switched off or no device at all */
interface PeopleMedia {
  audio: boolean;
  video: boolean;
}
/**
 * The participants as others see them (`state.people`, set by the plugin
 * `users` while in a room): name, picture and what they send, by peer id.
 * The own peer id (`state.room.peerLocalId`) works too.
 */
interface PeopleApi {
  /** Display name, unset while unnamed or not known yet */
  nameOf: (peerId?: string) => string | undefined;
  /** Profile picture as a checked, small `data:image/...` URL, safe for `src` */
  iconOf: (peerId?: string) => string | undefined;
  /** Microphone and camera as the peer reported them, `undefined` while unknown */
  mediaOf: (peerId?: string) => PeopleMedia | undefined;
}
/**
 * Base class of every plugin. A host (Briefing, ...) narrows `Context` to the
 * context object its plugins receive in `setup()`.
 *
 * @example
 * ```ts
 * export default class MyPlugin extends PluginBase<MyHostContext> {
 *   name = 'com.example.my-plugin'
 *   async setup(ctx: MyHostContext) {
 *     ctx.log.info('ready')
 *   }
 * }
 * ```
 */
declare abstract class PluginBase<Context = unknown> {
  /** Unique plugin name. External plugins use their reverse-DNS id, e.g. `com.example.my-plugin` */
  abstract name: string;
  /** Names of plugins this plugin depends on */
  requires?: string[];
  /**
   * Names of plugins this plugin must not run together with, e.g. two
   * providers of the same thing. Declaring it on one side is enough, hosts
   * read it in both directions.
   */
  conflicts?: string[];
  /** Schema of the configuration this plugin accepts, validated before `setup()` */
  configSchema?: Type<object>;
  /** Called once after all plugins are registered and configured */
  abstract setup(context: Context): Promise<void>;
  /** Cleanup at the end of life */
  dispose?: UseDisposeWithUtils;
  /** Setup order, lower runs earlier. Default `0` */
  sortWeight?: number;
}
/** Access to the other plugins, available on every context */
interface PluginRegistryApi<Plugin extends PluginBase<any> = PluginBase<any>> {
  getActivePluginNames: () => string[];
  getAvailablePluginNames: () => string[];
  getPlugin: (name: string) => Plugin | undefined;
}
/** A message tree of one language, e.g. `{ title: 'Countdown', start: 'Start' }` */
type LocaleMessages = Record<string, unknown>;
/** Messages of one language, inline or loaded on demand (`() => import('./de.json')`) */
type LocaleSource = LocaleMessages | (() => Promise<unknown>);
/**
 * Translations a plugin ships, by language. Either keyed by language code,
 * or straight from Vite's `import.meta.glob('./locales/*.json')` - the
 * language is then taken from the file name (`de.json` -> `de`).
 *
 * @example
 * ```ts
 * ctx.addLocaleMessages({ en: { title: 'Countdown' }, de: { title: 'Countdown' } })
 * ctx.addLocaleMessages(import.meta.glob('./locales/*.json')) // loads only the languages in use
 * ```
 */
type PluginLocales = Record<string, LocaleSource>;
interface LoggingInfo {
  messages: LogMessageCompact[];
}
interface BriefingTypeMetaExtensions {
  shared?: boolean;
  multiline?: boolean;
  hide?: boolean;
  color?: boolean;
  secret?: boolean;
}
declare function pluginTypeMeta<T extends BriefingTypeMetaExtensions>(meta: T): T;
interface TypeMeta extends BriefingTypeMetaExtensions {}
declare global {
  /**
   * Client-side merged plugin config. Plugins augment this from their own
   * `_types.ts` via `declare global { interface AppConfig { ... } }`.
   */
  interface AppConfig {}
}
type AppPluginContextApi = PluginRegistryApi<AppPluginBase>;
interface AppBaseContext<Config = AppConfig> {
  emitter: AppEmitter;
  config: Config;
  dispose: UseDisposeWithUtils;
  logging: LoggingInfo;
  plugins: AppPluginContextApi;
  log: LoggerInterface;
}
interface AppPluginBaseContext<Config = AppConfig> extends AppBaseContext<Config> {
  on: <U extends keyof AppEmitterFunctions>(event: U, listener: AppEmitterFunctions[U], opt?: EmitterSubscriberOptions) => DisposerFunction;
  hasPlugin: (name: string) => boolean;
}
/**
 * Base class of every Briefing plugin, see `PluginBase` for the members
 * (`name`, `requires`, `conflicts`, `configSchema`, `setup`, `sortWeight`).
 */
declare abstract class AppPluginBase<Context = AppBaseContext> extends PluginBase<Context> {}
/**
 * Keyboard shortcuts, registered with `ctx.addShortcuts()` and dispatched by
 * the `shortcuts` plugin: one listener for the whole app, with the common
 * guards (text fields, open dialogs, IME composition), hold keys, conflict
 * detection, the `?` overview and optional own bindings per user.
 */
/** Pressed and released: push-to-talk, hold-for-laser */
interface AppShortcutHold {
  /** Key went down (once, auto-repeat is swallowed) */
  down: (event: KeyboardEvent) => void;
  /** Key went up - or the window lost focus or was hidden while it was down */
  up: () => void;
}
/**
 * One shortcut. Give either `action` or `hold`.
 *
 * Bindings (`keys`) are written in this notation:
 * `M`, `Shift+M`, `Mod+Shift+M` (`Mod` = ⌘ on Apple, Ctrl
 * elsewhere), `Alt+K`, `Space`, `Escape`, `ArrowRight`, `PageDown`, `?`.
 * A binding without Mod/Ctrl/Alt whose key is a character (letter, digit,
 * symbol, Space) is a "single key": the operator may turn all of those off
 * (`shortcuts.singleKeys`), so important actions should have a chord too.
 */
interface AppShortcut {
  /** Stable id `<plugin>.<name>`, also the key of a user's own binding - never rename */
  id: string;
  /** What it does, as i18n key (shown in the overview) */
  title: string;
  /** Heading it is listed under, as i18n key; default `<plugin>.title` */
  group?: string;
  /** Default bindings, the first one is the main one */
  keys: string | string[];
  /** Runs on key down; auto-repeat only with `repeat` */
  action?: (event: KeyboardEvent) => void;
  /** Runs while the key is held instead of `action` */
  hold?: AppShortcutHold;
  /**
   * The shortcut applies right now, e.g. "in a room" or "my presentation is
   * shown". Called with the event when a key matches (return `false` to let
   * the key through untouched) and without one for listings.
   */
  when?: (event?: KeyboardEvent) => boolean;
  /** Also fires inside text fields (input, textarea, select, contenteditable) - only for chords */
  allowInEditable?: boolean;
  /** Space/Enter also fire while a button, link or other control has the focus (they would activate it) */
  allowOnControls?: boolean;
  /** Holding the key repeats `action` (paging, stepping); default: once per press */
  repeat?: boolean;
  /**
   * Of several shortcuts on the same key, the one with the highest priority
   * whose `when` allows it runs; default 0. Use a higher one for shortcuts that
   * apply only in a narrow situation (a presentation, a focused document), so
   * they win over the general meaning of the key.
   */
  priority?: number;
  /**
   * `presentation`: the key goes to the active presentation document
   * (`AppState.keyTarget`) and runs only while that belongs to this plugin
   * and is `ready()`. Several plugins may then use the same keys (paging
   * slides, photos and decks with the arrows) without conflict: only one
   * document is active at a time. Keep a `when` doing the same check for
   * Briefing before 2026-11-28, which ignores `scope`.
   */
  scope?: 'presentation';
}
/**
 * The presentation document that keys of `scope: 'presentation'` go to:
 * the last one clicked, focused or opened, across all plugins. A document
 * component sets `AppState.keyTarget` to its own on mount, `pointerdown` and
 * `focusin` (wrapped in `markRaw`), and clears it on unmount if it is still
 * its own.
 *
 * @example
 * ```ts
 * const keyTarget: AppKeyTarget = markRaw({ plugin: pluginName, docId, ready: () => loaded.value, go: doCommand })
 * const doMarkActive = () => app.state.keyTarget = keyTarget
 * onMounted(doMarkActive)
 * onBeforeUnmount(() => {
 *   if (app.state.keyTarget === keyTarget)
 *     app.state.keyTarget = undefined
 * })
 * ```
 */
interface AppKeyTarget {
  /** Name of the plugin whose document it is */
  plugin: string;
  /** The document (`docId` prop of the component) */
  docId: string;
  /** It shows something the keys can act on (a file is loaded) */
  ready: () => boolean;
  /** Run a command of the plugin's shortcuts (`next`, `prev`, ...) */
  go: (command: string) => void;
}
/** A registered shortcut, as kept in `AppGlobalContext.shortcuts` */
interface AppShortcutEntry extends AppShortcut {
  /** The keys, always as list */
  keys: string[];
  /** Name of the plugin that added it */
  pluginName: string;
}
/** Shortcuts as offered to menus (plugin `shortcuts`) */
interface AppShortcutsApi {
  /**
   * The key shown after a menu entry doing the same as shortcut `id`: the
   * shortest of its keys in effect (own bindings and `singleKeys` respected),
   * in binding notation - the menu formats it (`OuiMenuItem.shortcut`).
   * `undefined` when it has none, does not apply right now
   * (`when`) or the device has no keyboard to speak of (touch only).
   */
  keyFor: (id: string) => string | undefined;
  /** `keyFor(id)` formatted for the platform (`⇧⌘M` / `Ctrl+Shift+M`), for tooltips */
  labelFor: (id: string) => string | undefined;
}
declare global {
  interface AppState {
    /** Set while the plugin `shortcuts` is active */
    shortcuts?: AppShortcutsApi;
    /** The presentation document keys of `scope: 'presentation'` go to, see `AppKeyTarget` */
    keyTarget?: AppKeyTarget;
  }
}
/**
 * One change of a shared object as it arrives from a peer: a diff merged per
 * field by Lamport time (`time`) with the author id (`cid`) as tiebreak.
 * `null` values delete, records merge recursively.
 */
interface SyncChange {
  /** Lamport time of the change */
  time: number;
  /** Author id - decides ties deterministically (smaller wins) */
  cid: string;
  /** Diff object */
  data: any;
}
/** Where an update comes from, given by the connection it arrived on */
interface SyncOrigin {
  /** Peer id of the sender, as the connection knows it */
  peerId: string;
  /** The first message on this connection: the sender's full state (with what others wrote) */
  first?: boolean;
  /** Whether a peer is connected to us right now */
  isConnected?: (peerId: string) => boolean;
}
interface SyncGuardContext extends SyncOrigin {
  /** The merged object before this update (read only) */
  state: Readonly<Record<string, any>>;
  /** Forget the local value and history at `path` before the update applies */
  reset: (path: string[]) => void;
  /**
   * The peer id that signed the record `entry` at `path` of this object
   * (`SyncedObject.signEntry`), `undefined` if it carries no valid `sig`.
   * Peer ids are derived from the signing key, so this holds whether that
   * peer is connected or not. Cached, cheap to call again. Missing in
   * Briefing before 2026-10-30.
   */
  verifyEntry?: (path: string[], entry: Record<string, unknown>) => Promise<string | undefined>;
  /**
   * The record of a signed JSON string at `path` (`SyncedObject.signValue`)
   * and the peer id that signed it, `undefined` for anything else. Missing
   * in Briefing before 2026-10-30.
   */
  verifyValue?: (path: string[], value: unknown) => Promise<{
    record: Record<string, unknown>;
    signer: string;
  } | undefined>;
}
/**
 * Checks the changes of a peer before they merge into a shared object and
 * returns what may apply: it may drop changes or keys, e.g. so that a field
 * keeps its type and length, or that a participant only changes what is
 * theirs. The app has already checked the generic limits (clock, author id,
 * string length, nesting) and never lets a record replace a scalar field.
 * Fields that name an author should carry the author's signature
 * (`SyncedObject.signEntry`/`signValue`, checked with `ctx.verifyEntry`/
 * `verifyValue`): then nobody can invent or alter what a participant wrote,
 * also not of participants who are not connected. A guard may be async
 * (signature checks are); updates of one object still apply in order. See
 * `createSyncGuard` for the common cases.
 */
type SyncReceiveGuard = (changes: SyncChange[], ctx: SyncGuardContext) => SyncChange[] | Promise<SyncChange[]>;
/**
 * A plain object shared by all participants of the room. Change
 * `value` like any reactive Vue object; changes travel to everyone and merge
 * per field (last writer wins).
 */
interface SyncedObject<T extends object = object> {
  /** Reactive, shared state */
  readonly value: T;
  /** Stop syncing (also happens when the room ends) */
  dispose: UseDisposeWithUtils;
  /**
   * Check what the others send before it merges, see `SyncReceiveGuard`;
   * `undefined` removes the guard. Set it right after `getMO`, before the
   * first update arrives. Missing in Briefing before 2026-10: call it as
   * `obj.setReceiveGuard?.(guard)`.
   */
  setReceiveGuard?: (guard?: SyncReceiveGuard) => void;
  /**
   * `entry` (the record at `path` of this object) with the signature of this
   * participant (`sig`), to assign in one go: `value.items[id] = await
   * obj.signEntry([`items`, id], item)`. Covers the entry's own fields except
   * nested records (sign those as entries of their own) and `null`s. A
   * record with a `sig` always travels whole, so it cannot be mixed with
   * another version. Missing in Briefing before 2026-10-30.
   */
  signEntry?: <E extends Record<string, unknown>>(path: string[], entry: E) => Promise<E & {
    sig: string;
  }>;
  /**
   * `record` as a signed JSON string for the string field at `path`
   * (e.g. a shared file `{ id, name, owner }`), checked by receivers with
   * `ctx.verifyValue` or `createSyncGuard`'s `signed`. Missing in Briefing
   * before 2026-10-30.
   */
  signValue?: (path: string[], record: Record<string, unknown>) => Promise<string>;
}
/**
 * Shared state of the room, end-to-end encrypted over the peer connections
 * (`state.sync`, provided by the `sync` plugin; `undefined` outside a room).
 * Use ids prefixed with your plugin name; for a stage document use
 * `documentSyncId(pluginName, docId)` so two documents never share state.
 *
 * @example
 * ```ts
 * const sync = getAppContext().state.sync!
 * const counter = sync.getMO(`${pluginName}:counter`, { count: 0 })
 * counter.value.count++ // everyone sees the new value
 *
 * const ydoc = sync.getYDoc(documentSyncId(pluginName, props.docId))
 * ydoc.getText('body') // for editors with Yjs bindings
 * ```
 */
interface SyncApi {
  /** Shared plain object `id`, created with `initial` if nobody has it yet */
  getMO: <T extends object = object>(id: string, initial: T) => SyncedObject<T>;
  /** Shared Yjs document `id`; `create` builds a custom `Y.Doc` on first use */
  getYDoc: (id: string, create?: (y: typeof Y) => Y.Doc) => Y.Doc;
  /** Stop syncing `id` and everything below it (`<id>:...`) and forget it locally, e.g. for a document removed for good */
  release: (id: string) => Promise<void>;
  /** Ids of all shared objects (`getMO`), for debugging */
  keysforMO: Readonly<Ref<string[]>>;
  /**
   * Keep `id` and everything below it (`<id>:...`) in this tab: objects
   * created from now on are not wired to the peers, nothing is sent or
   * received. For a stage document prepared before anybody sees it; call it
   * before the first `getMO`/`getYDoc`. Ends with `release`. Missing in
   * Briefing before 2026-10-31.
   */
  setLocal?: (id: string) => void;
  /**
   * The content of `id` and everything below it (`<id>:...`) held in this
   * tab, to be handed to `seed` under another id. Plain objects as their
   * values, Yjs documents as an update. Missing in Briefing before
   * 2026-10-31.
   */
  snapshot?: (id: string) => SyncSnapshot;
  /**
   * Content for `id` and its children from `snapshot`, applied as own
   * changes when each object is created (`getMO`/`getYDoc`) - so a document
   * opened from a prepared one starts with its content. Call it before the
   * objects are created. Signatures (`signEntry`/`signValue`) are scoped to
   * room and object: what this participant signed in the source - also
   * with the key of an earlier room visit (`SyncSnapshot.self`, replaced by
   * the current peer id) - is signed again shortly after, what others
   * signed is left out. Missing in Briefing before 2026-10-31.
   */
  seed?: (id: string, snapshot: SyncSnapshot) => void;
}
/** One shared object of a `SyncSnapshot` */
interface SyncSnapshotObject {
  /** Below the snapshot's id: `''` for the object itself, else what follows `<id>:` */
  key: string;
  kind: 'mo' | 'ydoc';
  /** `mo`: the plain value; `ydoc`: the document as Yjs update (v2) */
  data: unknown;
}
/** The content of a shared object and its children, see `SyncApi.snapshot` */
interface SyncSnapshot {
  /** Room and id it was taken from: their signatures are scoped to them */
  room?: string;
  id?: string;
  /** Peer id of who took it: what it signed is signed again by the same participant later, see `SyncApi.seed` */
  self?: string;
  objects: SyncSnapshotObject[];
}
/** Name of the default stage among the room layouts, see `AppState.stageLayout` */
declare const STAGE_LAYOUT_DEFAULT = "stage";
/** A document open on the stage, see `StageApi.docs` */
interface StageDocument {
  id: string;
  /** Name of the `presentation` component showing it */
  type: string;
  /** Peer id of who opened it */
  createdBy?: string;
  /** A prepared document, only on the own stage (`StageApi.drafts`) */
  draft?: boolean;
  /** Name given for everybody by a moderator (or anybody outside moderated rooms); missing on Briefing before 2026-11-26 */
  title?: string;
}
/**
 * Somebody on the own stage without a connection behind it, see
 * `AppState.stageExtras`: a camera with a name, put there by a plugin
 * (`demo`, for screenshots). Room layouts show it like a remote camera;
 * chat, people list, sync and every other plugin do not know it.
 */
interface StageExtraPerson {
  id: string;
  name: string;
  stream: MediaStream;
}
/**
 * The shape a document asks for right now, on this device only, see
 * `StageApi.setDocShape`: what it shows (a slide, a page, a video) has
 * `aspect`, the component adds fixed pixels around it (a toolbar below,
 * a side panel). Room layouts that honor it (`bubbles`) size its tile so,
 * without the title row they add themselves.
 */
interface StageDocShape {
  /** Width by height of what it shows; unset: it fills its tile */
  aspect?: number;
  /** Fixed pixels the component adds beside what it shows */
  extraWidth?: number;
  /** Fixed pixels the component adds above and below what it shows */
  extraHeight?: number;
}
/** How `StageApi.openDoc`/`prepareDoc` open a document */
interface StageDocOpenOptions {
  /** Content to start with (`SyncApi.snapshot`), e.g. from the library */
  seed?: SyncSnapshot;
  /** Files for its component to take (`StageFilesApi.hand`) */
  files?: File[];
}
/**
 * The open stage documents for every room layout (`state.stage`, set by the
 * plugin `stage`): a layout that replaces the stage (`stage-container`)
 * shows them with the `presentation` component named by `type`, which gets
 * the prop `docId`.
 */
interface StageApi {
  /** Documents to show, in the order they were opened (moderation applied); empty outside a room */
  docs: StageDocument[];
  /** The local participant may close documents (always outside moderated rooms) */
  readonly mayEditDocs: boolean;
  /** Close a document for everybody, as the X on its tile does (without asking; it can be opened again from the people list) */
  closeDoc: (id: string) => void;
  /** The local participant may name documents for everybody (`renameDoc`); missing on Briefing before 2026-11-26 */
  readonly mayRenameDocs?: boolean;
  /**
   * Names a document for everybody (`StageDocument.title`), `''` gives the
   * automatic name back - as the stage's own title does when clicked.
   * Whether it was renamed (not without `mayRenameDocs`). Missing on
   * Briefing before 2026-11-26
   */
  renameDoc?: (id: string, title: string) => boolean;
  /** Prepared documents of this participant, only on the own stage; missing on Briefing before 2026-10-31 */
  drafts?: StageDocument[];
  /**
   * Opens a document for everybody - `undefined` at the document limit or
   * without permission (moderated room). Missing on Briefing before
   * 2026-10-31
   */
  openDoc?: (type: string, opt?: StageDocOpenOptions) => string | undefined;
  /**
   * Prepares a document on the own stage only, shown to everybody later as
   * a copy - `undefined` if the type cannot be prepared
   * (`AppComponent.prepare`). Missing on Briefing before 2026-10-31
   */
  prepareDoc?: (type: string, opt?: StageDocOpenOptions) => string | undefined;
  /**
   * "Avatar in the toolbar": the person (peer id, the own included) sits in
   * the toolbar as an avatar instead of in the layout; the voice keeps
   * playing, no video is shown. Only on this device, for this call; a layout
   * leaves out the main camera of such a person, screens stay.
   */
  isAvatar: (peerId?: string) => boolean;
  setAvatar: (peerId: string | undefined, avatar: boolean) => void;
  /**
   * The shape a document's component asks for now (a deck's slide size,
   * wide while its presenter view is open), overriding its type's
   * `AppComponent.aspect`; `undefined` clears it. Only on this device, for
   * the room visit. A component sets it while mounted and clears it when
   * unmounted. Missing on Briefing before 2026-10-31
   */
  setDocShape?: (docId: string, shape?: StageDocShape) => void;
  /** The shape set with `setDocShape`; missing on Briefing before 2026-10-31 */
  docShape?: (docId: string) => StageDocShape | undefined;
  /**
   * The title a document's component names it by now (the file a video
   * plays), shown in the document's head row and the people list instead
   * of its type's `AppComponent.title`; `undefined` clears it. Only on this
   * device, kept for the room visit, so a closed document keeps its name
   * in the list. A name given for everybody (`StageDocument.title`) goes
   * first. Missing on Briefing before 2026-11-26
   */
  setDocTitle?: (docId: string, title?: string) => void;
  /** The name to show: given for everybody (`StageDocument.title`), else set with `setDocTitle`; missing on Briefing before 2026-11-26 */
  docTitle?: (docId: string) => string | undefined;
}
/**
 * Files a stage document type shows (`AppComponent.files`, placement
 * `presentation`). A file dropped on the room window, picked with "Open
 * file" in the stage menu or sent to the stage from the chat opens a new
 * document of a type that takes it; when several do, the participant
 * chooses. A file matches by extension or by MIME type.
 */
interface AppDocumentFiles {
  /** File name extensions, lower case and without the dot, e.g. `['gpx']` */
  extensions?: string[];
  /** MIME types, `video/*` for a whole group. Received files may carry no or a generic type: list the extensions too */
  types?: string[];
  /** Bytes; a larger file is not offered to this document type */
  maxSize?: number;
  /**
   * What opening the file does, as i18n key, shown when several document
   * types take the file (e.g. "Present" and "Fill in" for a PDF). Default:
   * the component's `title`
   */
  action?: string;
  /**
   * How well this document type suits the file, read from its content
   * (e.g. a Markdown deck vs. a plain note): asked when several document
   * types take the file, the clearly best rated one is offered as the
   * suggestion. Higher is better; missing, failing or `0` says nothing.
   */
  rate?: (file: File) => number | Promise<number>;
  /**
   * Takes several files at once: files dropped or picked together that
   * this type takes (at least two) open as one document, e.g. a photo
   * album. The component gets them with `StageFilesApi.takeAll`; `take`
   * returns the first. Files no such type takes open one by one as before.
   */
  multiple?: boolean;
  /**
   * Extensions (lower case, without the dot) of files that belong to a file
   * of this type and open no document of their own, e.g. `['srt', 'vtt']`
   * for the subtitles of a video. Dropped or picked together with such a
   * file, they go to its document (`StageFilesApi.takeAll`, after the
   * file); with several, each to the one whose name it starts with
   * (`movie.de.srt` to `movie.mp4`), else to the first. Alone they open as
   * any other file. Missing on Briefing before 2026-11-24: ignored there.
   */
  companions?: string[];
}
/** A file as far as matching goes: name, MIME type and size */
interface StageFileInfo {
  name: string;
  type?: string;
  size?: number;
}
/** How `StageFilesApi.open` opens a file */
interface StageFileOpenOptions {
  /** Open as this document type without asking (one that takes the file) */
  type?: string;
  /**
   * Close this document once the new one is open: the same file shown as
   * another document type ("Show as page" in a presentation)
   */
  replace?: string;
  /**
   * Also offer the other targets (`addTarget`), e.g. "Send in the chat",
   * as for a file dropped on the room window. The participant is then
   * always asked, sending a file to the others is not done in passing.
   * Ignored with `type`
   */
  targets?: boolean;
}
/**
 * Somewhere else a file dropped on the room window can go besides a stage
 * document, offered next to the document types (`StageFilesApi.addTarget`),
 * e.g. the chat
 */
interface StageFileTarget {
  /** Unique among the targets */
  name: string;
  /** What taking the file does, as i18n key (e.g. "Send in the chat") */
  action: string;
  /** Whether it takes this file now; default: every file */
  accepts?: (file: StageFileInfo) => boolean;
  /** Takes the file the participant chose to give it */
  take: (file: File) => void | Promise<void>;
}
/**
 * Showing files on the stage (`state.stageFiles`), provided by the `stage`
 * plugin while in a room. Document components take the file they were
 * opened for with `take(docId)`; other plugins (e.g. the chat) offer
 * "Show on stage" for files `typesFor` knows.
 */
interface StageFilesApi {
  /** Names of the document types that show this file; empty if none, or if the participant may not open documents */
  typesFor: (file: StageFileInfo) => string[];
  /**
   * Opens a new document for the file, of the only matching type, of
   * `opt.type`, or of the one the participant chooses. Resolves the document id, `undefined` if
   * nothing was opened (no match, canceled, document limit, no permission)
   */
  open: (file: File, opt?: StageFileOpenOptions) => Promise<string | undefined>;
  /**
   * Opens files dropped or picked together: those a document type with
   * `files.multiple` takes (at least two) as one document of that type -
   * asked once for all of them -, every other file with `open`. `opt.type`
   * and `opt.replace` are ignored
   */
  openAll: (files: File[], opt?: StageFileOpenOptions) => Promise<void>;
  /**
   * For the component of a document opened by `open`: the file to show,
   * once - the next call returns `undefined`. Share it as if the
   * participant had picked it in the document.
   */
  take: (docId?: string) => File | undefined;
  /**
   * Like `take`, but all files the document was opened for (several with
   * `files.multiple`, see `openAll`; companions after the file they came
   * with, `files.companions`), once. Missing on Briefing before
   * 2026-10-31: fall back to `take`
   */
  takeAll?: (docId?: string) => File[];
  /**
   * Gives `files` to the component of document `docId` (`take`/`takeAll`)
   * before it mounts, as if it had been opened for them, e.g. a document
   * opened from the library or a prepared one shown to everybody. Missing
   * on Briefing before 2026-10-31
   */
  hand?: (docId: string, files: File[]) => void;
  /**
   * For document components: the files this document shows from this
   * device (picked here, taken with `take`), complete, so they can be
   * shared again with a copy of the document - prepared ones shown to
   * everybody, documents saved to the library. Call it whenever they
   * change, `[]` when none; the component then takes them again with
   * `take`/`takeAll` and shares them as if picked. Missing on Briefing
   * before 2026-10-31: call it as `stageFiles.hold?.(docId, files)`
   */
  hold?: (docId: string, files: File[]) => void;
  /** The files document `docId` holds (`hold`); missing on Briefing before 2026-10-31 */
  heldFiles?: (docId: string) => File[];
  /**
   * Offers another target for files dropped on the room window (`open`
   * with `targets`) while in this room. Returns the function to remove it
   */
  addTarget: (target: StageFileTarget) => () => void;
}
declare global {
  interface AppState {
    /** Showing files on the stage, set by the `stage` plugin while in a room */
    stageFiles?: StageFilesApi;
  }
}
/**
 * Who is speaking, measured by each client itself from the audio it plays
 * (and its own microphone). Nothing goes over the network. Set by the
 * plugin `speaker` (empty outside a room); other plugins read it, e.g. a
 * picture-in-picture view follows `active`, a layout lets speakers grow.
 */
interface SpeakerState {
  /** Level 0..1 per peer id (own included), smoothed, in steps of 0.05 */
  level: Record<string, number>;
  /** Speaking per peer id (own included), without flicker on short sounds */
  speaking: Record<string, boolean>;
  /** Remote peer currently holding the floor; stays after a pause until somebody else speaks. Never the own peer */
  active?: string;
  /**
   * Measuring pauses while the tab is hidden. A plugin that shows speakers
   * outside the tab (picture-in-picture) keeps it running until it calls the
   * returned function.
   */
  keepMeasuring: () => () => void;
  /**
   * "Do the others hear me?" (option `hearingCheck`, in a room only): asks
   * the others to measure the own microphone and shows the result. The
   * microphone menu offers it while set.
   */
  doCheckHearing?: () => void;
  /** A hearing check runs right now */
  checkingHearing: boolean;
  /**
   * Speaking time in ms per peer id (own included) since entering the room,
   * as measured here - not while the tab was hidden. Not reactive, read it
   * when needed (e.g. on a timer).
   */
  talkTime: () => Record<string, number>;
}
/** A remote participant in `state.visitors`, keyed by peer id */
interface RoomVisitorState {
  id: string;
  error?: string;
  visitor: Raw<RoomVisitor>;
  stream?: Raw<MediaStream>;
}
/** Which columns of the room are shown, see `AppState.panes` */
interface RoomPanes {
  stage: boolean;
  chat: boolean;
}
declare global {
  interface AppState {
    /** Internal: enter and leave rooms */
    roomManager?: RoomManager;
    /** Is the technology supported? */
    isSupported: boolean;
    /** The actual room object */
    room?: Room;
    /** Admission state in the current room */
    roomState?: RoomState;
    /** Why the peers refused us, while `roomState` is `rejected` and they said */
    roomRejectReason?: RoomRejectReason;
    /** Mode of the room being entered or in, from the link fragment */
    roomMode?: RoomMode;
    /**
     * Set while the lobby is shown: the room is not entered yet, plugins
     * prepare the participant (placement `lobby`, e.g. camera preview).
     */
    lobby?: {
      name: string;
      secret?: string;
      mode: RoomMode;
    };
    /**
     * Set while a room link without password is open: the room is not
     * entered yet, its password is asked for (or a new room started), see
     * `app.askPassword`. Links from the start page always carry one.
     */
    roomPassword?: {
      name: string;
      mode: RoomMode;
    };
    /**
     * The password typed into that prompt, kept while the room entered with
     * it stays empty. A wrong password leads into an empty room of its own,
     * indistinguishable from being the first (by design: nobody can probe
     * whether a room exists), so the empty stage asks to check it. Cleared
     * as soon as anyone else shows up - then the password is proven right.
     */
    roomPasswordEntered?: string;
    /**
     * What to share on entering the room, instead of the choice remembered
     * per room and device. Set by the lobby to what it shows switched on,
     * and when a call resumes after an update reload, so camera and
     * microphone come back exactly as they were.
     */
    roomMedia?: MediaStartOptions;
    /** Reactive visitors info */
    visitors: Record<string, RoomVisitorState>;
    /** Shared state of the room, see `SyncApi`. Set while in a room (plugin `sync`) */
    sync?: SyncApi;
    /** Participants' names, pictures and media by peer id (plugin `users`), see `PeopleApi` */
    people?: PeopleApi;
    /** Who is speaking (plugin `speaker`), see `SpeakerState` */
    speaker?: SpeakerState;
    /** The open stage documents (plugin `stage`), see `StageApi` */
    stage?: StageApi;
    /**
     * Extra camera tiles without a peer behind them, only on the own stage
     * (plugin `demo`), see `StageExtraPerson`. Room layouts add them after
     * the visitors. Missing before 2026-10-31.
     */
    stageExtras?: StageExtraPerson[];
    /**
     * The room layout chosen on this device: the `name` of a
     * `stage-container` component, unset for the default
     * (`STAGE_LAYOUT_DEFAULT`). One that is missing or not shown in this
     * room falls back to the default, see `chooseStageLayout`.
     */
    stageLayout?: string;
    /** Media handling via the `media` plugin */
    media: MediaState;
    /**
     * Every local stream announced via `appSetMediaStream`, by name (see
     * `stream-names`). The main camera is also in `media.stream`.
     */
    streamsLocal: Record<string, Raw<MediaStream>>;
    /** @deprecated Layout: Contain or crop video representation */
    fill: boolean;
    /** @deprecated Layout: Show my video smaller. Contains my ID */
    maximized: string;
    /** Which sidebar to show */
    sidebarMode: string;
    /**
     * The room's columns next to the sidebar: stage (tiles) and chat. Their
     * defaults follow `roomMode` (video: stage, chat: chat column); with
     * neither on, a chat room shows the chat and a video room the stage.
     */
    panes: RoomPanes;
  }
}
declare global {
  interface AppConfig {}
}
interface AppComponentBasic {
  /** Location where the component will be used */
  /** An internal name */
  name?: string;
  /** A public title */
  title?: string;
  /** The actual Vue component */
  component: Component;
  /** A value that can be passed to the component, like a plugin specific state */
  value?: any;
  /** Number indicating the position of placement */
  sortWeight?: number;
  /** Icon component, used where the placement shows one (e.g. the admin navigation) */
  icon?: Component;
  /**
   * Set by the host, not by the plugin: the component comes from an external
   * plugin (loaded from `/plugins/<id>/`). Hosts use it to fence in markup
   * they do not control, e.g. `stage` shows only a placeholder for a
   * minimized external document.
   */
  readonly external?: boolean;
  /**
   * Only show the component in rooms of these modes, e.g. `['video']` for
   * camera or stage settings that mean nothing in a chat room. Outside a
   * room (`state.roomMode` unset) it is always shown. Default: all modes.
   */
  roomModes?: RoomMode[];
  /**
   * Only show the component while this returns `true`; reactive, read
   * where the components are listed. E.g. a sidebar tab that exists only
   * while something runs. Default: always.
   */
  visible?: () => boolean;
  /**
   * Only for `presentation`: participant thumbnails never cover this
   * document while it is shown large - the stage lays it out beside them,
   * as with the "side by side" setting. For documents with controls at
   * their edges, e.g. a video player.
   */
  keepClear?: boolean;
  /**
   * Only for `presentation`: width by height this document type looks best
   * at (a map `1`, photos `4 / 3`), measured without the title row above
   * it. Room layouts that honor it (`bubbles`) give its tile that shape and
   * leave the rest of the space to others. Default: it fills its tile.
   */
  aspect?: number;
  /**
   * Only for `presentation`: smallest tile size in pixels at which a
   * document of this type is still usable; room layouts that honor it
   * (`bubbles`) rather stack tiles than shrink them below. Default: a
   * size fitting most documents.
   */
  minWidth?: number;
  minHeight?: number;
  /**
   * Only for `presentation`: `false` when a document of this type cannot be
   * prepared ahead (on the own stage first, then shown to everybody as a
   * copy, see `SyncApi.snapshot`) - e.g. because its content is signed for
   * the room and the document, or does not live in the shared state.
   * Default: it can.
   */
  prepare?: boolean;
  /**
   * Only for `presentation`: `false` when a document of this type cannot be
   * saved to the library (plugin `library`): its content, signed by others
   * or for this room, would not come back. What the participant signed
   * itself and the files it holds (`StageFilesApi.hold`) do. Default: it
   * can. Missing on Briefing before 2026-10-31.
   */
  save?: boolean;
  /**
   * Only for `presentation`: files this document type shows. Dropped on
   * the room window, picked with "Share file" in the stage menu or sent from
   * the chat, such a file opens a new document of this type; the component
   * takes it with `state.stageFiles.take(docId)`.
   */
  files?: AppDocumentFiles;
}
/** A sidebar tab: needs a `name` and an icon as SVG source */
interface AppComponentSidebar extends AppComponentBasic {
  /** A tab in the sidebar (`sidebar-left` is unused) */
  placement: 'sidebar-left' | 'sidebar-right';
  name: string;
  /** Icon as SVG code */
  iconSvg: string;
  /**
   * The page fills the sidebar height and scrolls its parts itself (e.g. a
   * list above fixed actions). By default the sidebar scrolls the page
   * together with its title, and the page must not scroll itself.
   */
  fixedLayout?: boolean;
  /**
   * Id of the shortcut that opens this tab (and closes it again); its key is
   * shown after the tab's entry in the sidebar menus while the tab is closed
   */
  shortcutId?: string;
}
interface AppComponentSimple extends AppComponentBasic {
  placement:
  /** Global additions outside the routing, like for overlays (beta etc.) */
  'app-addition' |
  /**
   * A document type on the stage (whiteboard, editor, ...). Any number of
   * documents can be open at once, each in its own tile. The component gets
   * the prop `docId` and keeps its shared state under `documentSyncId(name,
   * docId)` (e.g. `sync.getYDoc(...)`), so two documents of the same type do
   * not share content. `name` is the document type and defaults to the
   * plugin's name (one document type per plugin); a plugin with several
   * types names each.
   */
  'presentation' |
  /** Panel in settings */
  'settings' |
  /**
   * Inside the "Call" card at the top of the room settings, below the call
   * duration (only during a call), e.g. the planned end of the call
   * (`timer`). Gets no props; render nothing when there is nothing to show.
   */
  'settings-call' |
  /**
   * Foot of the room settings, below all panels: one component at most.
   * Without one the version shows there, linked to `app.aboutUrl`; the
   * `briefing` plugin puts version and legal pages there.
   */
  'settings-footer' |
  /**
   * Stuff that is above stage, like hint for sharing. Rendered inside the
   * stage's layout container, which sets `--stage-inset-{top,right,bottom,
   * left}` to the edges the thumbnails take: position against them to stay
   * on the main stage. Thumbnails have z-index 1000
   */
  'stage-overlay' |
  /**
   * The room's status area: small pills stacked at the top right of the
   * room, above stage and chat (video and chat rooms, mobile too), e.g. a
   * running timer or the raised hands. For state everybody should notice
   * at a glance, so the toolbar keeps only actions. Gets no props; render
   * nothing while there is nothing to show. The area itself lets pointer
   * events through, the pills take them: use class `room-status-pill` (on a
   * `button` or a `div`) for the standard look. Keep a pill one line high;
   * details belong in a popover or dialog opened from it. Sorted by
   * `sortWeight`, top to bottom. Notices (`ctx.notify`) stack right below
   * the pills.
   */
  'room-status' |
  /**
   * A room layout: fills the room's main area in place of the stage. Set a
   * unique `name` and a `title` (i18n key); the participant picks one in
   * the stage settings, kept per device (`state.stageLayout`), and the app
   * shows only that one - the default stage (`name: 'stage'`) when none or
   * a missing one is chosen, see `chooseStageLayout`. `roomModes` limits it
   * to rooms where it fits (the others get the stage). Gets no props: read
   * the people from `state.visitors`/`state.streamsLocal`/`state.people`,
   * speakers from `state.speaker`, documents from `state.stage`, and show
   * streams with `StreamView`.
   */
  'stage-container' |
  /**
   * A layer over every video tile (camera or screen, local and remote),
   * e.g. a highlight ring or floating emoji. It covers the whole tile
   * (`inset: 0`) above the video and the avatar, below the name label and
   * the tile buttons, and has `pointer-events: none` (set `auto` on own
   * elements to make them clickable). Gets `StageTileProps`; render nothing
   * for tiles the component does not care about.
   */
  'stage-tile' |
  /**
   * Small inline badges in a video tile's name label, after the name and
   * the mute icon, e.g. a raised hand. Keep them icon-sized (about 14px).
   * Gets `StageTileProps`. While a badge is shown the label stays visible
   * on thumbnails too, where it is otherwise only shown on hover.
   */
  'stage-tile-badge' |
  /**
   * One row of the people list (sidebar `users`), after the name and the
   * microphone/camera state, e.g. a role badge or a menu of actions for
   * this person. Gets `UsersItemProps`. Keep it compact (icon-sized
   * badges, icon buttons): the sidebar is narrow, on a phone a sheet.
   */
  'users-item' |
  /**
   * The people list (sidebar `users`), below the list: what else is in the
   * room, e.g. the stage's documents - open, prepared and closed (`stage`).
   * Gets no props; render nothing when there is nothing to show.
   */
  'users-footer' |
  /**
   * The people list (sidebar `users`), between the title and the list:
   * notes and actions for everybody in the room, e.g. "ask everyone to
   * mute". Render nothing when there is nothing to say.
   */
  'users-header' |
  /**
   * The chat column between stage and sidebar (`state.panes.chat`); in a
   * chat room without open documents it is the main area, on narrow
   * screens next to the stage a sheet (titled by `title`). Must only be one!
   */
  'pane-chat' |
  /** If alone in the room, show share card. Must only be one! */
  'stage-share' |
  /** Share card content for direct-mode rooms (no server, no room link), see the `direct` plugin */
  'direct-invite' |
  /** Replace the whole default sidebar. Must only be one! */
  'sidebar-container' |
  /** The toolbar itself. Must only be one! */
  'toolbar' |
  /** Replace the whole right toolbar. Must only be one! */
  'toolbar-sidebar-container' | 'toolbar-sidebar' |
  /** Buttons or similar for the toolbar */
  'toolbar-left' | 'toolbar-middle-left' | 'toolbar-middle-right' | 'toolbar-right' |
  /**
   * Start page, the group of secondary ways in below the big start button
   * ("Start as chat", ...), drawn as pills. Use class `start-secondary-link`.
   * Used by "pwa" and "direct".
   */
  'welcome-secondary' |
  /**
   * Start page, options for the new room right below the big start button,
   * holding for it and "Start as chat" alike (e.g. "Moderated", plugin
   * `moderation`). To change the room both links open, inject
   * `startRoomSecretKey` (`@/lib/start-room-name`) and wrap its password
   * (`wrap`); several options add up.
   */
  'welcome-options' |
  /** Start page between room name input and footer. Used by "history" plugin. */
  'welcome-middle' |
  /**
   * The layout of the whole start page, replacing the built-in one (e.g.
   * `briefing-airmail`). One component; it calls `useStartPage()`
   * (`@/lib/use-start-page`) for room name, password and start links, and
   * renders the slots of `app-start.vue` (`label`, `secondary`, `middle`,
   * `footer` with `thirdParty`, `help`) plus the `welcome-*` placements.
   */
  'start-layout' |
  /**
   * Start page and lobby, small controls in the top right corner, e.g. the
   * language (`i18n`) and light or dark (`settings`). Render one icon
   * button with class `app-page-corner-button`, opening a menu if needed.
   */
  'page-corner' |
  /** The top level */
  'room' |
  /**
   * Before entering an audio or video room (`state.lobby` is set): prepare
   * the participant, e.g. camera preview and on/off switches (`media`).
   * Without any component here the room is entered right away.
   */
  'lobby' |
  /** Fields in the lobby's side column above "Join", e.g. the display name (`users`) */
  'lobby-form' |
  /**
   * The goodbye page after quitting a room (`/_bye`, plugin `bye`), below
   * its buttons and the call rating, e.g. a way to send feedback (`tisendo`).
   * Gets no props; the quit call is in `readRoomExit()` (`@/lib/room-exit`).
   * Any interaction with it stops the countdown to `app.exitUrl`.
   */
  'bye' |
  /**
   * A section of the admin area (`/_admin`, an `OuiApp`), shown after a
   * successful admin login. Set `title` (i18n key) and `icon`. The component
   * gets an `adminFetch(url)` prop that sends the admin token.
   */
  'admin' |
  /**
   * An entry in the foot of the admin area's navigation, e.g. a link to an
   * analytics dashboard. Gets no props; render an `OuiSidebarNavItem`, or
   * nothing while it has nothing to show.
   */
  'admin-nav';
}
/** A component a plugin adds with `ctx.addComponent()` */
type AppComponent = AppComponentSimple | AppComponentSidebar;
/** One entry of a menu another plugin owns; compatible with `OuiMenuItem` */
interface AppMenuItem {
  title?: string;
  icon?: Component;
  checked?: boolean;
  disabled?: boolean;
  /** Destructive action, drawn in the danger color */
  danger?: boolean;
  header?: boolean;
  /** Runs right in the click, so it may call APIs that need a user gesture (`getDisplayMedia`) */
  action?: () => void;
  /** Entries one level down, instead of an `action` (choices like a size); missing on Briefing before 2026-11-26 */
  submenu?: AppMenuItem[];
  /**
   * Id of the shortcut (`ctx.addShortcuts`) that does exactly the same as this
   * entry right now; its key is shown after the title. Only set it while that
   * holds, e.g. not for "share another screen" when the key stops all shares.
   */
  shortcutId?: string;
  /** The key shown, filled in from `shortcutId` by `menuSectionItems()` */
  shortcut?: string;
}
/**
 * Entries a plugin adds to a menu of another plugin, as a group; groups are
 * separated (unless `joinPrevious`) and sorted by `sortWeight`. `items` is read whenever the menu
 * renders, so it may depend on reactive state.
 */
interface AppMenuSection {
  /**
   * - `stage` - the share menu of the stage (`stage` plugin): screens, documents, fullscreen
   * - `camera` - the camera menu (`media` plugin): toolbar button and lobby, below the cameras
   * - `stage-tile` - the menu of one camera or screen tile (`stage` plugin),
   *   local or remote; `items` gets the tile and returns nothing for tiles
   *   it does not care about. Read when the menu opens.
   * - `stage-doc` - the menu of one stage document (`stage` plugin): its
   *   tile and its row in the people list, also for prepared ones
   *   (`doc.draft`); `items` gets the document. Missing on Briefing before
   *   2026-10-31.
   */
  placement: 'stage' | 'camera' | 'stage-tile' | 'stage-doc';
  /** `tile` is only set for `stage-tile`, `doc` only for `stage-doc` */
  items: (tile?: StageTileProps, doc?: StageDocument) => AppMenuItem[];
  sortWeight?: number;
  roomModes?: RoomMode[];
  /**
   * No separator before this group: its entries continue the group before,
   * e.g. one more option of the same kind for some tiles only
   */
  joinPrevious?: boolean;
}
/** The tile a `stage-tile` or `stage-tile-badge` component decorates */
interface StageTileItem {
  /** Id of the tile, stable while the stream is shown */
  id: string;
  /** What the tile shows; the tile placements see only `camera` and `screen` */
  kind: 'camera' | 'screen' | 'document' | 'share' | 'placeholder';
  /** The own camera or screen */
  isLocal: boolean;
  /** The tile stands for a participant (not a document) */
  isVisitor: boolean;
  /** The remote participant, unset for local tiles */
  visitor?: RoomVisitor;
  /** Name the stream is sent under, see `stream-names` */
  streamName?: string;
}
/** Props of `stage-tile` and `stage-tile-badge` components */
interface StageTileProps {
  item: StageTileItem;
  /**
   * The participant the tile belongs to: the remote peer id, or the own
   * `state.room.peerLocalId` on local tiles. Unset while not known yet
   */
  peerId?: string;
  /** Same as `item.isLocal` */
  isLocal: boolean;
  /** Same as `item.streamName`, e.g. `video` for the main camera (`isMainCameraStream`) */
  streamName?: string;
}
/** Props of `users-item` components: one person of the people list */
interface UsersItemProps {
  /**
   * The connections of this person: one peer id per tab or device (a user
   * with several tabs shows once). For the own row `state.room.peerLocalId`;
   * empty while not known yet
   */
  peerIds: string[];
  /** The own row */
  self: boolean;
  /** Display name as the list shows it, unset while unnamed or connecting */
  name?: string;
}
/**
 * A short notice (toast), see `AppPluginContext.notify`. Notices show
 * below the room's status pills (`room-status`), so the two never cover
 * each other; outside a room at the top right, on a phone at the bottom.
 * Something that stays as long as a state lasts (a running timer, a
 * recording) belongs in a `room-status` pill instead.
 */
interface AppNotice {
  /**
   * Notifying again with the same id replaces the shown notice. Unique
   * within the plugin (the app prefixes it with the plugin's name)
   */
  id?: string;
  /** Color and icon; screen readers read `warn` and `error` at once. Default `info` */
  mode?: 'info' | 'success' | 'warn' | 'error';
  /** Translated text, e.g. `ctx.i18n.t(...)` */
  title: string;
  message?: string;
  /**
   * Milliseconds until it closes by itself, `-1` stays until closed. The
   * time pauses while the pointer or the focus is on the notices. Default
   * by mode: success 4 s, info 5 s, warn 8 s, error stays
   */
  timeout?: number;
  /** Without `onCancel` a click on the notice runs it; with, two buttons show */
  onAction?: () => void;
  actionLabel?: string;
  onCancel?: () => void;
  cancelLabel?: string;
  /** The notice is gone, for whatever reason */
  onClose?: () => void;
}
/** Where a component is shown, see the comments on each value of `AppComponent['placement']` */
type AppComponentPlacement = AppComponent['placement'];
/**
 * The app as seen by plugins and their Vue components (`getAppContext()`).
 * Also available as `ctx` in `setup()`.
 */
interface AppGlobalContext extends AppBaseContext {
  /** The Vue app, e.g. to register global components */
  vue: App;
  router: Router;
  /**
   * Reactive app state shared by all plugins: room, peers (`visitors`),
   * media, shared state (`sync`). Plugins add their own via
   * `declare global { interface AppState { ... } }`.
   */
  state: AppState;
  /** All registered components, read them per placement with `computedComponents()` */
  components: AppComponent[];
  /** All registered menu sections, read them with `menuSectionItems()` */
  menus: AppMenuSection[];
  /** All registered keyboard shortcuts (reactive), see `AppPluginContext.addShortcuts` */
  shortcuts: AppShortcutEntry[];
  /** All registered leave guards, see `AppPluginContext.addLeaveGuard` and `leaveReasons()` */
  leaveGuards: AppLeaveGuardEntry[];
  i18n: {
    /** Translate an i18n key (`$t` in templates), with named parameters (`{ name }`) */
    t: (key: string, named?: Record<string, unknown>) => string;
    /** Current UI language, e.g. `de` (reactive where the host's i18n is) */
    locale: () => string;
    /** @internal Host hook behind `AppPluginContext.addLocaleMessages` */
    addMessages?: (pluginId: string, locales: PluginLocales) => Promise<void>;
  };
  /** @internal Host hook behind `AppPluginContext.count`, once per plugin, key and day */
  counts?: {
    add: (pluginName: string, key: string) => void;
  };
  /** @internal Host hook behind `AppPluginContext.notify`; ids come prefixed */
  notices?: {
    show: (notice: AppNotice & {
      id: string;
    }) => void;
    close: (id: string) => void;
  };
}
/**
 * What a plugin's `setup(ctx)` receives: one context per plugin. Its
 * methods (`addComponent`, `addShortcuts`, `notify`, `count`,
 * `addLeaveGuard`, ...) act in the plugin's name - ids are prefixed with
 * it, and what they add is removed with the plugin. That is why they are
 * not on `AppGlobalContext`, the one object all plugins share and
 * components get from `getAppContext()`. A component that needs one of
 * them gets the function from `setup()` through a module of the plugin:
 *
 * @example
 * ```ts
 * // lib/notify.ts
 * export const notify = shallowRef<(notice: AppNotice) => void>()
 * // setup(ctx)
 * notify.value = notice => void ctx.notify(notice)
 * // a component
 * notify.value?.({ id: 'done', title: app.i18n.t(`${pluginName}.done`) })
 * ```
 */
interface AppPluginContext extends AppPluginBaseContext, AppGlobalContext {
  /** Show a Vue component at a placement (stage document, toolbar button, sidebar, settings panel, ...). Removed with the plugin */
  addComponent: (info: AppComponent) => void;
  /** Add entries to a menu another plugin owns, e.g. the stage share menu */
  addMenuSection: (info: AppMenuSection) => void;
  /**
   * Add the plugin's translations. They live under the plugin's name, so
   * `title` of plugin `com.example.countdown` becomes the key
   * `com.example.countdown.title`.
   * Ship at least `en`, the fallback language; languages the app does not
   * offer are ignored. No need to await: texts update once loaded.
   *
   * @example
   * ```ts
   * // locales/en.json: { "title": "Countdown", "start": "Start" }
   * void ctx.addLocaleMessages(import.meta.glob('./locales/*.json'))
   * ctx.addComponent({ placement: 'presentation', title: `${pluginName}.title`, component })
   * ```
   */
  addLocaleMessages: (locales: PluginLocales) => Promise<void>;
  /**
   * Add keyboard shortcuts. They work while the plugin `shortcuts` is on
   * (default), are listed in its overview (`?`) and removed with the plugin
   * or by calling the returned function. Text fields, open dialogs and IME
   * composition are guarded centrally; the key's default (scrolling, a
   * button press) is prevented only when a shortcut runs.
   *
   * @example
   * ```ts
   * ctx.addShortcuts([
   *   { id: 'media.mic', title: 'media.shortcutMic', keys: ['M', 'Mod+Shift+M'], action: () => doToggleMic(), when: () => !!ctx.state.room },
   *   { id: 'pointer.laser', title: 'pointer.shortcutLaser', keys: 'L', hold: { down: () => laser.value = true, up: () => laser.value = false } },
   * ])
   * ```
   */
  addShortcuts: (shortcuts: AppShortcut | AppShortcut[]) => () => void;
  /**
   * Show a short notice (toast) below the room's status pills: something
   * happened ("Time is up", "Anna left"), or needs a decision ("Camera
   * blocked - Try again"). Returns a function that closes it; notices of
   * the plugin also close with it. Only on the setup context, see
   * `AppPluginContext` for calling it from a component.
   *
   * @example
   * ```ts
   * const close = ctx.notify({ id: 'end', title: ctx.i18n.t(`${pluginName}.end`), timeout: 10000 })
   * ctx.notify({ id: 'failed', mode: 'warn', title, message, timeout: -1, actionLabel: t('retry'), onAction: doRetry, onCancel: () => {} })
   * ```
   */
  notify: (notice: AppNotice) => () => void;
  /**
   * Count that something happened, for the operator's statistics (admin
   * area, Statistics): only a number per day and key, nothing about the
   * participant, the room or the time of day. For what the operator should
   * know about but nobody reports ("the background map does not load: no
   * WebGL"). Counted at most once per tab and day; the server takes only the
   * keys the plugin names under `counts` in its `plugin-manifest.json`.
   * Optional, missing before 2026-11-26.
   *
   * @example
   * ```ts
   * // plugin-manifest.json: "counts": ["baseMap.webgl"]
   * ctx.count?.('baseMap.webgl')
   * ```
   */
  count?: (key: string) => void;
  /**
   * Something would be lost if the page closed or the room were left now:
   * `reason` returns one translated sentence saying what ("The recording
   * is still running"), or nothing while all is fine. Asked on demand,
   * never cached. Closing the tab then makes the browser ask first (with
   * its own text - browsers show no text of a page there); leaving the
   * room within the app shows a dialog listing every reason. Removed with
   * the plugin or by calling the returned function.
   *
   * @example
   * ```ts
   * ctx.addLeaveGuard(() => recording.value ? ctx.i18n.t(`${pluginName}.leave.recording`) : undefined)
   * ```
   */
  addLeaveGuard: (reason: AppLeaveGuard) => () => void;
  /**
   * Add a page of the plugin to the router. Like `ctx.router.addRoute()`,
   * but removed with the plugin (or by calling the returned function).
   * Missing before 2026-12-18.
   *
   * @example
   * ```ts
   * ctx.addRoute({ path: '/_hello', name: pluginName, component: async () => import('./components/page.vue') })
   * ```
   */
  addRoute: (route: RouteRecordRaw) => () => void;
  /**
   * A navigation guard, like `ctx.router.beforeEach()`, removed with the
   * plugin (or by calling the returned function). Missing before 2026-12-18.
   */
  onBeforeRoute: (guard: NavigationGuardWithThis<undefined>) => () => void;
  /**
   * A hook after each navigation, like `ctx.router.afterEach()`, removed
   * with the plugin (or by calling the returned function). Missing before
   * 2026-12-18.
   */
  onAfterRoute: (hook: NavigationHookAfter) => () => void;
  /**
   * Run `fn` now and stop everything reactive it starts when the plugin is
   * disposed: `watch()`, `watchEffect()`, `computed()` and composables
   * (`useEventListener()`, `useStorage()` and the like of vueuse), which
   * otherwise live for ever when called outside a component. Returns what
   * `fn` returns. Only what `fn` starts before it returns counts: start
   * watchers after an `await` in a `scope()` call of their own. Missing
   * before 2026-12-18.
   *
   * @example
   * ```ts
   * const online = ctx.scope(() => {
   *   const online = useOnline()
   *   watch(online, value => log.info('online', value))
   *   return online
   * })
   * ```
   */
  scope: <T>(fn: () => T) => T;
  /**
   * Publish something of the plugin in the app state (`ctx.state[key] =
   * value`) and take it back when the plugin is disposed, unless somebody
   * else has set another value since. Returns a function that takes it back
   * now. Missing before 2026-12-18.
   *
   * @example
   * ```ts
   * ctx.setState('myApi', createMyApi())
   * ```
   */
  setState: <K extends keyof AppState>(key: K, value: AppState[K]) => () => void;
}
/** What a plugin would lose if the page closed now, see `AppPluginContext.addLeaveGuard` */
type AppLeaveGuard = () => string | undefined | false | null;
/** A registered leave guard */
interface AppLeaveGuardEntry {
  pluginName: string;
  reason: AppLeaveGuard;
}
/**
 * Base class of a Briefing client plugin; a plugin module exports its class
 * as `default`. `implements AppPlugin` is enough, no runtime base needed.
 */
declare abstract class AppPlugin extends AppPluginBase<AppPluginContext> {}
/** Briefing's `plugin-manifest.json`: the generic manifest with Briefing's `$schema` */
declare const manifestSchema: Type<Omit<{
  $schema?: string | undefined;
  url?: string | undefined;
  description?: string | undefined;
  author?: string | undefined;
  authorUrl?: string | undefined;
  fundingUrl?: string | Record<string, string> | undefined;
  minAppVersion?: string | undefined;
  css?: boolean | undefined;
  build?: string | undefined;
  id: string;
  name: string;
  version: string;
}, "counts" | "$schema" | "csp"> & {
  $schema?: string | undefined;
  csp?: {
    connect?: string[] | undefined;
    img?: string[] | undefined;
    media?: string[] | undefined;
    font?: string[] | undefined;
    style?: string[] | undefined;
    frame?: string[] | undefined;
  } | undefined;
  counts?: string[] | undefined;
}>;
/**
 * The laser pointer (plugin `pointer`). Set while the plugin is active.
 * Plugins that show something to point at place a `PointerLayer` over it.
 */
interface PointerApi {
  /** Laser pointer switched on by this participant (stage menu, or `L` held) */
  active: boolean;
  /**
   * The laser points or draws right now (`active`, or `L` or Space held) and
   * this participant may point. A surface with own drag gestures (a map)
   * leaves the pointer to the laser while this is `true`.
   */
  readonly pointing?: boolean;
  /** @internal Implementation behind `PointerLayer` */
  component: Component;
}
declare global {
  interface AppState {
    /** Laser pointer, set while the plugin `pointer` is active */
    pointer?: PointerApi;
  }
}
/** Where a speech-to-text engine stands, see `TranscriberApi.status` */
type TranscriberStatus = 'idle' | 'loading' | 'ready' | 'error';
/** What `TranscriberApi.transcribe` heard */
interface TranscriberResult {
  /** `''` when nothing intelligible was said */
  text: string;
  /** The language transcribed as (ISO 639-1): the one asked for, or the one detected */
  language?: string;
}
/** A speech model the participant may pick, see `TranscriberApi.models` */
interface TranscriberModel {
  id: string;
  /** Name and where it runs, e.g. "Parakeet TDT v3 (CPU)" */
  label: string;
  /** Download in MB, loaded once per browser */
  sizeMb?: number;
}
/**
 * Speech to text in the participant's own browser (`state.transcriber`),
 * provided by an engine plugin (e.g. `com.apperdeck.plugin.transcript`) and
 * used by plugins that write down what is said (`record`: "Write
 * transcript"). The audio never leaves the browser: the engine and its model
 * load from the instance itself.
 */
interface TranscriberApi {
  /** Reactive. `loading` while the model is fetched and compiled */
  readonly status: TranscriberStatus;
  /** Reactive, `0..1` while `loading` (`undefined` when unknown) */
  readonly progress?: number;
  /** Reactive, segments waiting to be transcribed */
  readonly pending: number;
  /** Reactive, what runs once loading started, e.g. "Whisper small (CPU)" */
  readonly label?: string;
  /**
   * Fetch and compile the model ahead of the first `transcribe` (which
   * does it as well). Rejects when the engine cannot run here.
   */
  prepare: () => Promise<void>;
  /**
   * Text of one utterance: mono PCM at `TRANSCRIBER_SAMPLE_RATE`, at most
   * `TRANSCRIBER_MAX_SECONDS` long, in `language` (ISO 639-1) or, without
   * one, in the language the engine detects (which costs extra time).
   * Calls are queued and answered in order.
   */
  transcribe: (pcm: Float32Array, opt?: {
    language?: string;
  }) => Promise<TranscriberResult>;
  /**
   * Reactive: the running model is fast enough for `transcribeInterim`
   * (cost grows with the length, well below real time - Parakeet; not
   * Whisper, which pads every input to 30 s). Absent or `false` until a
   * model is loaded.
   */
  readonly live?: boolean;
  /**
   * Interim text of an utterance still being spoken, for showing words
   * while they are said: the same input as `transcribe`, sent again as it
   * grows. Never queued and never loads a model: resolves `undefined` right
   * away while the engine is busy or not `live` (or the language needs a
   * slower model), so finished utterances never wait for it.
   */
  transcribeInterim?: (pcm: Float32Array, opt?: {
    language?: string;
  }) => Promise<TranscriberResult | undefined>;
  /**
   * Reactive, the models this browser can run, for a picker. Absent when
   * the engine offers no choice.
   */
  readonly models?: readonly TranscriberModel[];
  /** Reactive, the id picked with `setModel`; `undefined` = the engine decides */
  readonly model?: string;
  /**
   * Pick the model (`undefined`: the engine decides again), remembered in
   * this browser. Applies from the next `transcribe` once the queue is
   * empty; the new model loads then.
   */
  setModel?: (id?: string) => void;
}
/** Sample rate of the PCM passed to `TranscriberApi.transcribe` */
declare const TRANSCRIBER_SAMPLE_RATE = 16000;
/** Longest utterance `transcribe` takes (the window of Whisper-like models) */
declare const TRANSCRIBER_MAX_SECONDS = 28;
declare global {
  interface AppState {
    /** Speech to text in the browser, set while an engine plugin is active */
    transcriber?: TranscriberApi;
  }
}
/** A language pair a translator offers (ISO 639-1) */
interface TranslatorPair {
  from: string;
  to: string;
}
/**
 * Translation in the participant's own browser (`state.translator`),
 * provided by an engine plugin (e.g. `com.apperdeck.plugin.transcript`) for
 * plugins that show what is said in another language. The text never
 * leaves the browser: the engine and its models load from the instance
 * itself, one model per language pair, on first use.
 */
interface TranslatorApi {
  /** Reactive. `loading` while a pair's model is fetched and compiled */
  readonly status: TranscriberStatus;
  /** Reactive, `0..1` while `loading` (`undefined` when unknown) */
  readonly progress?: number;
  /** The pairs this instance offers */
  readonly pairs: readonly TranslatorPair[];
  /** Whether `from` -> `to` is offered */
  canTranslate: (from: string, to: string) => boolean;
  /**
   * `text` in `to`. Sentence by sentence; calls are answered in order.
   * Rejects for a pair that is not offered or a model that cannot load.
   */
  translate: (text: string, opt: TranslatorPair) => Promise<string>;
}
declare global {
  interface AppState {
    /** Translation in the browser, set while an engine plugin offers it */
    translator?: TranslatorApi;
  }
}
/**
 * Get the app context from within a Vue component. Shortcut to the
 * equivalent `inject` call, but with safety net. It is the context all
 * plugins share: `notify`, `addShortcuts`, `count` and `addLeaveGuard`
 * belong to one plugin and are only on what its `setup(ctx)` gets, see
 * `AppPluginContext`.
 */
declare function getAppContext(): AppGlobalContext | never;
/**
 * The key to show after a menu entry doing the same as shortcut `id` (see
 * `AppShortcutsApi.keyFor`), for menus built as `OuiMenuItem` directly;
 * `undefined` without the plugin `shortcuts`.
 */
declare function menuShortcut(app: Pick<AppGlobalContext, 'state'>, id: string | undefined): string | undefined;
/**
 * A button's tooltip with the key of the shortcut doing the same appended,
 * `Microphone (M)`; just `text` while there is none (see `menuShortcut`).
 */
declare function tooltipShortcut(app: Pick<AppGlobalContext, 'state'>, text: string, id: string | undefined): string;
/**
 * Entries of all sections for a menu, separated by an empty entry; reactive
 * when used inside a `computed`. `shortcutId` is turned into the `shortcut`
 * to show.
 */
declare function menuSectionItems(app: AppGlobalContext, placement: AppMenuSection['placement'], tile?: StageTileProps, doc?: StageDocument): AppMenuItem[];
/** Vue computed list of components for a certain placement */
declare function computedComponents(placement: AppComponentPlacement, orderby?: string[]): import("vue").ComputedRef<AppComponent[]>;
/**
 * The room layout to show among `layouts` (the `stage-container` components
 * of this room): the one named `chosen`, else the default stage, else the
 * first. So a layout whose plugin is off, or that does not show in this
 * room (`roomModes`, `visible`), falls back by itself.
 */
declare function chooseStageLayout(layouts: AppComponent[], chosen?: string): AppComponent | undefined;
/** The room layouts of the current room (`stage-container`), e.g. for a choice in the settings */
declare function computedStageLayouts(): import("vue").ComputedRef<AppComponent[]>;
/** The room layout to show now, following `state.stageLayout`, see `chooseStageLayout` */
declare function computedStageLayout(): import("vue").ComputedRef<AppComponent | undefined>;
/** What `useStorage` of vueuse and plain code need */
interface DeviceStorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}
/**
 * Storage for settings of this device - use it instead of `localStorage`.
 * With vueuse: `useStorage(key, initial, deviceStorage)` instead of
 * `useLocalStorage(key, initial)`.
 */
declare const deviceStorage: DeviceStorageLike;
/** Whether this device remembers settings beyond the tab (reactive) */
declare const deviceRemembered: Readonly<Ref<boolean>>;
interface FileTransportOptions {
  /** How long a request may take before it fails, ms. Default 30 s */
  requestTimeout?: number;
  /** How long to wait for the channel to the sharing peer, ms. Default 15 s */
  connectTimeout?: number;
}
/**
 * Shares files of this tab with the other participants and fetches byte
 * ranges of the files they share, over an encrypted `PeerDataChannel`.
 * Nothing is uploaded: a file stays in the tab that offered it, the others
 * ask for the ranges they need. Put `{ id, owner }` (and whatever else the
 * viewers need, like name and size) into the shared state yourself.
 *
 * On a channel opened with `broadcast` (`PeerDataChannel.broadcasting`),
 * a range is served once for everybody: requests for it within a moment
 * are answered together, and every participant keeps the pieces a while
 * (up to 24 MB, a minute), so its own request for the same range is
 * answered without asking. Worth it where everybody fetches the same file
 * at about the same time (photos on the stage, a video watched together).
 *
 * @example
 * ```ts
 * ctx.on('appWillEnterRoom', ({ room, dispose }) => {
 *   const transport = setupFileTransport(ctx.state.openDataChannel!(room, { name: pluginName }))
 *   dispose.add(transport.dispose)
 * })
 * // Sharing: const id = transport.offer(file)
 * // Viewing: const bytes = await transport.fetchRange(owner, id, 0, 1024)
 * ```
 */
declare function setupFileTransport(channel: PeerDataChannel, opt?: FileTransportOptions): {
  offer: (file: Blob) => string;
  withdraw: (id: string) => void;
  /** The file behind id `id`, if it is shared from this tab */
  offeredFile: (id: string) => Blob | undefined;
  fetchRange: (peerId: string, id: string, start: number, end: number) => Promise<Uint8Array>;
  dispose: ((strictSync?: boolean) => Promise<any> | void) & {
    readonly disposed: number;
    add: (obj?: DisposerFunction | {
      dispose: DisposerFunction;
    }) => DisposerFunction | undefined;
    remove: (disposable: DisposerFunction | {
      dispose: DisposerFunction;
    }) => Promise<void> | void;
    dispose: (strictSync?: boolean) => Promise<any> | void;
    disposeSync: () => void;
    sync: () => void;
    getSize(): number;
    isDisposed(): boolean;
    [Symbol.dispose](): void | Promise<any>;
    [Symbol.asyncDispose](): Promise<any>;
  } & {
    timeout: (fn: TimerExecFunction, timeout?: number) => DisposerFunction;
    interval: (fn: TimerExecFunction, interval?: number) => DisposerFunction;
    intervalPause: (fn: TimerExecFunction, interval?: number) => DisposerFunction;
    on: (emitter: any, eventName: string, fn: (ev?: any) => void, ...args: any[]) => DisposerFunction;
    once: (emitter: any, eventName: string, fn: (ev?: any) => void, ...args: any[]) => DisposerFunction;
  };
};
type FileTransport = ReturnType<typeof setupFileTransport>;
/** Size in pixels */
interface PointerSize {
  width: number;
  height: number;
}
/** Area in pixels, relative to the surface's top left corner */
interface PointerBox extends PointerSize {
  left: number;
  top: number;
}
/** How the content is fitted into its surface, as CSS `object-fit` */
type PointerFit = 'contain' | 'cover' | 'fill';
/**
 * Laser pointer over a surface: place it as the last child of an element
 * with `position: relative` that shows the content (a video, a page). While
 * a participant has the laser pointer on, moving over that element shows a
 * dot to everybody, at the same spot of the content whatever their layout.
 *
 * Renders nothing without the plugin `pointer`.
 *
 * @example
 * ```vue
 * <div class="my-surface" style="position: relative">
 *   <video ref="video" style="object-fit: contain" ... />
 *   <PointerLayer :target="`my-plugin:${docId}`" :media="video" />
 * </div>
 * ```
 *
 * Content the plugin places itself (a map, a zoomable canvas) passes
 * `contentBox`: where the content is drawn right now, in surface pixels.
 * Content coordinates are then 0..1 across that box, the same spot for
 * everybody even when each participant pans and zooms on their own.
 */
declare const PointerLayer: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
  /**
   * What is pointed at, the same for every participant (e.g. the document
   * id, plus the page number for paged content). Pointers show only on
   * layers with the same target.
   */
  target: {
    type: StringConstructor;
    required: true;
  };
  /** Element that draws the content; its intrinsic size and `object-fit` place the content in the surface */
  media: {
    type: PropType<HTMLVideoElement | HTMLImageElement | HTMLCanvasElement | null>;
    default: undefined;
  };
  /** Intrinsic size of the content, if there is no `media` element */
  contentSize: {
    type: PropType<PointerSize>;
    default: undefined;
  };
  /** How the content is fitted, default: the `object-fit` of `media`, else `fill` */
  fit: {
    type: PropType<PointerFit>;
    default: undefined;
  };
  /**
   * Where the content is drawn, in pixels relative to the surface; wins
   * over `media`, `contentSize` and `fit`. May be far larger than the
   * surface (a map of the world, zoomed in).
   */
  contentBox: {
    type: PropType<PointerBox>;
    default: undefined;
  };
  /** Content is shown mirrored (e.g. the own camera) */
  mirrored: {
    type: BooleanConstructor;
    default: boolean;
  };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
  [key: string]: any;
}> | null, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
  /**
   * What is pointed at, the same for every participant (e.g. the document
   * id, plus the page number for paged content). Pointers show only on
   * layers with the same target.
   */
  target: {
    type: StringConstructor;
    required: true;
  };
  /** Element that draws the content; its intrinsic size and `object-fit` place the content in the surface */
  media: {
    type: PropType<HTMLVideoElement | HTMLImageElement | HTMLCanvasElement | null>;
    default: undefined;
  };
  /** Intrinsic size of the content, if there is no `media` element */
  contentSize: {
    type: PropType<PointerSize>;
    default: undefined;
  };
  /** How the content is fitted, default: the `object-fit` of `media`, else `fill` */
  fit: {
    type: PropType<PointerFit>;
    default: undefined;
  };
  /**
   * Where the content is drawn, in pixels relative to the surface; wins
   * over `media`, `contentSize` and `fit`. May be far larger than the
   * surface (a map of the world, zoomed in).
   */
  contentBox: {
    type: PropType<PointerBox>;
    default: undefined;
  };
  /** Content is shown mirrored (e.g. the own camera) */
  mirrored: {
    type: BooleanConstructor;
    default: boolean;
  };
}>> & Readonly<{}>, {
  media: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement | null;
  contentSize: PointerSize;
  fit: PointerFit;
  contentBox: PointerBox;
  mirrored: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
/** What the default slot of `StreamView` gets */
interface StreamViewSlot {
  /** The video element, e.g. for `PointerLayer :media` */
  video?: HTMLVideoElement;
  /** The picture's track, e.g. for statistics */
  videoTrack?: MediaStreamTrack;
  /** The stream is live (has a live track) */
  streamActive: boolean;
  /**
   * No picture to show: no video track, or the main camera switched off
   * (`state.media.videoMute` for the own, `state.people.mediaOf` for others;
   * a switched off camera still sends black frames). Show an avatar then.
   */
  videoOff: boolean;
  /** The browser holds the sound (only, the picture plays) until the participant clicks or presses a key (autoplay policy); any gesture retries */
  needsGesture: boolean;
  /** Try to play again, e.g. from a play button */
  doPlay: () => Promise<void>;
}
/**
 * One participant's stream - a camera or a shared screen - the way the
 * stage plays it: the picture in a `<video>` that is always muted (so the
 * autoplay policy never stops it), the sound in its own `<audio>` on the
 * chosen speaker, playback retried after a blocked start, tracks that
 * arrive one by one (Firefox) picked up, and for remote streams the size
 * it is seen at reported to the sender (`appReportVideoView`, used by the
 * plugin `video-adapt` to send just enough).
 *
 * Renders the two elements (while the stream is live) and the default
 * slot (`StreamViewSlot`) for avatar, name and buttons; style the video
 * with `videoClass` (`-mirrored` and `data-fit` are set on it).
 *
 * @example
 * ```vue
 * <div class="my-tile">
 *   <StreamView v-slot="{ videoOff }" :stream="stream" :view-id="id" :peer-id="peerId" :stream-name="name" video-class="my-video">
 *     <img v-if="videoOff" :src="app.state.people?.iconOf(peerId)">
 *   </StreamView>
 * </div>
 * ```
 */
declare const StreamView: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
  stream: {
    type: PropType<MediaStream>;
    default: undefined;
  };
  /** Stable id of this view, required to report its size to the sender */
  viewId: {
    type: StringConstructor;
    default: undefined;
  };
  /** Owner: the remote peer id, or the own one */
  peerId: {
    type: StringConstructor;
    default: undefined;
  };
  /** The own stream: never played, never reported */
  isLocal: {
    type: BooleanConstructor;
    default: boolean;
  };
  /** Name it is sent under (`stream-names`); only the main camera can be switched off */
  streamName: {
    type: StringConstructor;
    default: undefined;
  };
  /** Do not play the sound, e.g. muted by a moderator */
  muted: {
    type: BooleanConstructor;
    default: boolean;
  };
  mirrored: {
    type: BooleanConstructor;
    default: boolean;
  };
  /** `cover` fills the element, `contain` shows the whole picture */
  fit: {
    type: PropType<"cover" | "contain">;
    default: string;
  };
  /**
   * Edge length (px) the picture is really seen at, when it differs from
   * the element's size (scaled by a transform); measured otherwise
   */
  viewSize: {
    type: NumberConstructor;
    default: undefined;
  };
  /** Class of the video element */
  videoClass: {
    type: StringConstructor;
    default: undefined;
  };
  /**
   * Shown outside the page (a picture-in-picture window): the sender keeps
   * sending in full while the page itself is hidden. Measure its size
   * there and pass `viewSize`, the page's own observers pause then.
   */
  detached: {
    type: BooleanConstructor;
    default: boolean;
  };
}>, () => (import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
  [key: string]: any;
}> | import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
  [key: string]: any;
}>[])[], {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
  /** `streamActive` or `videoOff` changed, e.g. for styling the element around (also once at start) */
  state: (_state: {
    streamActive: boolean;
    videoOff: boolean;
  }) => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
  stream: {
    type: PropType<MediaStream>;
    default: undefined;
  };
  /** Stable id of this view, required to report its size to the sender */
  viewId: {
    type: StringConstructor;
    default: undefined;
  };
  /** Owner: the remote peer id, or the own one */
  peerId: {
    type: StringConstructor;
    default: undefined;
  };
  /** The own stream: never played, never reported */
  isLocal: {
    type: BooleanConstructor;
    default: boolean;
  };
  /** Name it is sent under (`stream-names`); only the main camera can be switched off */
  streamName: {
    type: StringConstructor;
    default: undefined;
  };
  /** Do not play the sound, e.g. muted by a moderator */
  muted: {
    type: BooleanConstructor;
    default: boolean;
  };
  mirrored: {
    type: BooleanConstructor;
    default: boolean;
  };
  /** `cover` fills the element, `contain` shows the whole picture */
  fit: {
    type: PropType<"cover" | "contain">;
    default: string;
  };
  /**
   * Edge length (px) the picture is really seen at, when it differs from
   * the element's size (scaled by a transform); measured otherwise
   */
  viewSize: {
    type: NumberConstructor;
    default: undefined;
  };
  /** Class of the video element */
  videoClass: {
    type: StringConstructor;
    default: undefined;
  };
  /**
   * Shown outside the page (a picture-in-picture window): the sender keeps
   * sending in full while the page itself is hidden. Measure its size
   * there and pass `viewSize`, the page's own observers pause then.
   */
  detached: {
    type: BooleanConstructor;
    default: boolean;
  };
}>> & Readonly<{
  onState?: ((_state: {
    streamActive: boolean;
    videoOff: boolean;
  }) => any) | undefined;
}>, {
  fit: "contain" | "cover";
  mirrored: boolean;
  stream: MediaStream;
  viewId: string;
  peerId: string;
  isLocal: boolean;
  streamName: string;
  muted: boolean;
  viewSize: number;
  videoClass: string;
  detached: boolean;
}, SlotsType<{
  default: StreamViewSlot;
}>, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
/** Default longest string of a field taken from a peer (`createSyncGuard`) */
declare const SYNC_GUARD_STRING_MAX = 4096;
/** Default most entries of a map field (`createSyncGuard`) */
declare const SYNC_GUARD_KEYS_MAX = 1000;
/** A field holding one string (often JSON); `null` removes it */
interface SyncStringRule {
  type: 'string';
  /** Longest value, default `SYNC_GUARD_STRING_MAX` */
  max?: number;
  /** Further check of the value, e.g. one of a few words */
  test?: (value: string) => boolean;
  /**
   * Peer id the value belongs to, e.g. `owner` of a shared file. Without
   * `signed` the value is taken only from that peer while it is connected;
   * with `signed`, only if that peer signed it. `undefined` = anybody may set
   * it (with `signed`: anybody who signs it).
   */
  owner?: (value: string) => string | undefined;
  /**
   * The value is a JSON record signed by its author
   * (`SyncedObject.signValue([field], record)`): taken only with a valid
   * signature - by the peer `owner` names, if given - from whoever passes it
   * on, connected or not. Unsigned and forged values are dropped; `''`
   * (cleared) passes like `null`. On a host
   * without signatures (Briefing before 2026-10-30) it falls back to the
   * `owner` rule above.
   */
  signed?: boolean;
}
/** A field holding a finite number within `min`..`max`; `null` removes it */
interface SyncNumberRule {
  type: 'number';
  min?: number;
  max?: number;
  /** Only whole numbers */
  integer?: boolean;
}
/** A field holding `true` or `false`; `null` removes it */
interface SyncBooleanRule {
  type: 'boolean';
}
/** A field holding a record of string entries, e.g. one per peer; `null` removes an entry */
interface SyncMapRule {
  type: 'map';
  /** Which keys are valid */
  key?: (key: string) => boolean;
  /** Most entries, counted with those already there; default `SYNC_GUARD_KEYS_MAX` */
  maxKeys?: number;
  /** The entries */
  entry: SyncScalarRule;
  /**
   * Each entry belongs to the peer whose id is its key (presence, pointers):
   * set or removed only by that peer while it is connected. Others may
   * remove (or pass on) the entry of a peer that is gone.
   */
  byPeer?: boolean;
}
type SyncScalarRule = SyncStringRule | SyncNumberRule | SyncBooleanRule;
type SyncFieldRule = SyncScalarRule | SyncMapRule;
/**
 * A receive guard (`SyncedObject.setReceiveGuard`) from a description of
 * the fields: only the named top-level fields are taken, each with its
 * type and bounds - a string stays a string, a map stays a record of
 * scalars, so no peer can turn a field into something the others can no
 * longer write. Signed values (`signed`) are taken only with a valid
 * signature of their author, from whoever passes them on; other owned
 * values (`owner`, `byPeer`) only from their owner while it is connected.
 * With `signed` rules the guard is async.
 *
 * @example
 * ```ts
 * const shared = sync.getMO<DocState>(documentSyncId(pluginName, docId), {})
 * shared.setReceiveGuard?.(createSyncGuard({
 *   // Written as `doc.file = await shared.signValue(['file'], info)`
 *   file: { type: 'string', signed: true, owner: v => parseFileInfo(v)?.owner },
 *   page: { type: 'string', max: 256 },
 *   control: { type: 'string', test: v => v === 'owner' || v === 'all' },
 * }))
 * ```
 */
declare function createSyncGuard(fields: Record<string, SyncFieldRule>): SyncReceiveGuard;
export { RoomPanes as $, PeerStream as $t, TranslatorPair as A, PluginLocales as At, AppComponentPlacement as B, VideoProcessor as Bt, computedStageLayout as C, union as Cn, AppShortcutsApi as Ct, tooltipShortcut as D, LoggerInterface as Dn, pluginTypeMeta as Dt, menuShortcut as E, LogLevelAliasType as En, BriefingTypeMetaExtensions as Et, TranscriberResult as F, MediaManager as Ft, AppMenuItem as G, PeerDataChannel as Gt, AppGlobalContext as H, AppEmitter as Ht, TranscriberStatus as I, MediaManagerDeviceInfo as It, AppPlugin as J, RoomEvents as Jt, AppMenuSection as K, PeerDataChannelEvents as Kt, PointerApi as L, MediaStartOptions as Lt, TRANSCRIBER_SAMPLE_RATE as M, PeopleMedia as Mt, TranscriberApi as N, ModerationApi as Nt, getAppContext as O, LocaleMessages as Ot, TranscriberModel as P, ModerationRole as Pt, UsersItemProps as Q, ConnectionRoute as Qt, manifestSchema as R, MediaState as Rt, computedComponents as S, tuple as Sn, AppShortcutHold as St, menuSectionItems as T, DisposerFunction as Tn, AppPluginContextApi as Tt, AppLeaveGuard as U, VideoView as Ut, AppComponentSidebar as V, VideoProcessorOptions as Vt, AppLeaveGuardEntry as W, OpenPeerDataChannel as Wt, StageTileItem as X, RoomRejectReason as Xt, AppPluginContext as Y, RoomMode as Yt, StageTileProps as Z, RoomState as Zt, setupFileTransport as _, real as _n, SyncSnapshotObject as _t, SyncMapRule as a, Type as an, StageFileTarget as at, deviceStorage as b, string as bn, AppShortcut as bt, SyncStringRule as c, boolean as cn, StageApi as ct, StreamViewSlot as d, func as dn, SyncApi as dt, RoomVisitor as en, RoomVisitorState as et, PointerLayer as f, int as fn, SyncChange as ft, FileTransportOptions as g, object as gn, SyncSnapshot as gt, FileTransport as h, number as hn, SyncReceiveGuard as ht, SyncFieldRule as i, Infer as in, StageFileOpenOptions as it, TRANSCRIBER_MAX_SECONDS as j, PeopleApi as jt, TranslatorApi as k, LocaleSource as kt, createSyncGuard as l, double as ln, StageDocOpenOptions as lt, PointerSize as m, none as mn, SyncOrigin as mt, SYNC_GUARD_STRING_MAX as n, SendParameters as nn, AppDocumentFiles as nt, SyncNumberRule as o, any as on, StageFilesApi as ot, PointerFit as p, literal as pn, SyncGuardContext as pt, AppNotice as q, Room as qt, SyncBooleanRule as r, TrackStats as rn, StageFileInfo as rt, SyncScalarRule as s, array as sn, STAGE_LAYOUT_DEFAULT as st, SYNC_GUARD_KEYS_MAX as t, RoomVisitorEvents as tn, SpeakerState as tt, StreamView as u, float as un, StageDocument as ut, DeviceStorageLike as v, record as vn, SyncedObject as vt, computedStageLayouts as w, UseDisposeWithUtils as wn, AppPluginBase as wt, chooseStageLayout as x, stringLiterals as xn, AppShortcutEntry as xt, deviceRemembered as y, rpc as yn, AppKeyTarget as yt, AppComponent as z, ProcessedVideoTrack as zt };