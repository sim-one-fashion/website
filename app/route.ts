import { storefrontDocument } from '@/lib/storefront-document';

export function GET(request: Request) {
  return storefrontDocument(request.method);
}

export const HEAD = GET;
