declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    GOOGLE_PLACES_API_KEY?: string;
    GOOGLE_PLACES_ID?: string;
  }
}
