# Accessibility and browser security

## Forms and navigation

- Give each control a visible label and meaningful accessible name. Connect error text with aria-describedby and mark invalid fields.
- Preserve entered values after a rejected submission. Focus the first invalid field or an accessible error summary.
- Show a pending submission state and prevent accidental repeats where appropriate. Server-side idempotency still owns duplicate-write safety.
- Use anchors for navigation and buttons for actions. Preserve modifier-click, opening links in a new tab, and browser history.
- Keep visible focus indicators and a logical keyboard sequence. Dialogs need focus management, an accessible name, and a way to close them.
- Use semantic headings, meaningful alt text, sufficient contrast, and reduced-motion preferences. Do not rely on color alone to convey state.
- Test mobile widths, zoom, long labels, empty results, and slow or failed requests.

## Browser security

- Render untrusted content as text. If rich HTML is required, use a maintained sanitizer with an explicit allowlist. Do not build a sanitizer with regular expressions.
- Validate user-controlled link schemes and redirect destinations. Prevent javascript: URLs and open redirects.
- Keep session credentials in an appropriate secure cookie configuration. Do not put bearer tokens in URLs or expose long-lived secrets to browser storage.
- Treat CSRF, authentication, and object authorization as separate checks. Same-origin requests can still be unauthorized.
- Use the framework's supported CSP integration and verify required script nonces when enabling a policy. Do not weaken the policy with broad exceptions to hide errors.
- Validate upload size, type, ownership, and storage destination on the server. A file-picker accept attribute is only UI guidance.
- Check postMessage origins and expected payload shapes before handling messages.
- Do not log passwords, tokens, full form bodies, or sensitive API responses.

## Tests

- Query controls by role and accessible name. Avoid brittle CSS selectors and arbitrary sleeps.
- Assert a real persisted outcome after a reload, not only that the submit handler ran.
- Test keyboard navigation and focus recovery after validation failure.
- Run automated accessibility checks on core pages, then manually check keyboard and focus behavior. Automated checks do not prove full accessibility.
- Test unauthorized endpoint calls directly and verify that one account cannot see another account's cached or stored data.

## Sources

- [WAI forms tutorials](https://www.w3.org/WAI/tutorials/forms/).
- [WAI ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/).
- [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing).
- [OWASP XSS prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html).
- [OWASP CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).
