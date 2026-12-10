# Manual launch commands

Use these when the bundled script cannot run, or to confirm a result. Replace `example.com` with the client domain. All commands only read; none change the site.

## Redirects and HTTPS

```sh
# Every hop with its status code. Expect one 301 or 308 to https://, then 200.
curl -sIL http://example.com | grep -Ei '^(HTTP|location)'

# The www and non-www hosts must end on the same URL.
curl -sIL https://www.example.com | grep -Ei '^(HTTP|location)'

# HSTS and X-Robots-Tag headers on the final page.
curl -sI https://example.com | grep -Ei '^(strict-transport-security|x-robots-tag)'
```

## TLS certificate

```sh
echo | openssl s_client -servername example.com -connect example.com:443 2>/dev/null \
  | openssl x509 -noout -subject -issuer -dates
```

`notAfter` is the expiry date. Under 14 days is a blocker; under 30 days is a warning unless renewal is automatic.

## Crawling and indexing

```sh
curl -s https://example.com/robots.txt
curl -s https://example.com/ | grep -io '<meta[^>]*name="robots"[^>]*>'
curl -s -o /dev/null -w '%{http_code}\n' https://example.com/sitemap.xml
curl -s -o /dev/null -w '%{http_code}\n' https://example.com/wp-sitemap.xml
```

On WordPress also run `wp option get blog_public`. It must print `1`.

## 404 page

```sh
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' https://example.com/this-page-does-not-exist-4821
```

Expect `404` and no redirect URL.

## Mixed content and staging leftovers

```sh
curl -s https://example.com/ | grep -Eo '(src|href)="http://[^"]+"' | sort -u
curl -s https://example.com/ | grep -Eio 'lorem ipsum|staging\.|localhost|dev\.[a-z0-9-]+\.' | sort -u
```

Links (`<a href="http://...">`) to other sites are not mixed content. Scripts, styles, images, iframes and fonts over `http://` are.

## DNS and email records

```sh
dig +short A example.com
dig +short A www.example.com
dig +short MX example.com
dig +short TXT example.com | grep -i spf
dig +short TXT _dmarc.example.com
```

- Both the apex and `www` must resolve.
- If the domain sends email (contact forms, WooCommerce orders), it needs one SPF record (`v=spf1 ...`) that includes the sending service, and a DMARC record (`v=DMARC1; p=none` at minimum). DKIM uses a selector chosen by the email provider, so check it in the provider dashboard.
- Never change MX records during a website launch unless the client asked for an email move.

On Windows without `dig`, use `Resolve-DnsName example.com -Type MX` in PowerShell.
