export function GET(request: Request) {
  const url = new URL(request.url);
  url.pathname = '/storefront';
  return Response.redirect(url, 308);
}

export const HEAD = GET;
