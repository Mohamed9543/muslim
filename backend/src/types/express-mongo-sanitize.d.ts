declare module 'express-mongo-sanitize' {
  import { RequestHandler } from 'express';

  interface Options {
    replaceWith?: string;
    onSanitize?: (info: { req: unknown; key: string }) => void;
    dryRun?: boolean;
    allowDots?: boolean;
  }

  function mongoSanitize(options?: Options): RequestHandler;

  export = mongoSanitize;
}
