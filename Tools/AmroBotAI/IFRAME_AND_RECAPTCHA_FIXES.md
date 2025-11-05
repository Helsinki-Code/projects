# X-Frame-Options and reCAPTCHA Error Fixes

This document outlines the fixes for widget embedding issues.

## ✅ Fixed Issues

### 1. X-Frame-Options Error
**Error:** `Refused to display 'https://test.amrobotai.com/' in a frame because it set 'X-Frame-Options' to 'sameorigin'`

**Root Cause:** The server was setting `X-Frame-Options: SAMEORIGIN` which prevents the widget from being embedded in iframes on other domains.

**Fixes Applied:**

1. **Updated `public/_headers` file:**
   - Removed invalid `X-Frame-Options: ALLOWALL` (not a valid value)
   - Kept `Content-Security-Policy: frame-ancestors *` which is the modern way to allow iframe embedding
   - This file is used by Netlify/Vercel deployments

2. **Updated `public/.htaccess` file:**
   - Added specific rules for `/widget/*` routes to unset X-Frame-Options
   - Set CSP headers to allow embedding from any domain
   - Added global unset of X-Frame-Options (CSP handles security)
   - This file is used by SiteGround/Apache deployments

3. **Updated Widget Component:**
   - Added CSP meta tag in the document head as a fallback
   - Removes any existing X-Frame-Options meta tags

**Valid X-Frame-Options Values:**
- `DENY` - Prevents all framing
- `SAMEORIGIN` - Only allows framing from same origin
- `ALLOW-FROM uri` - Deprecated, not widely supported

**Modern Approach:**
Use `Content-Security-Policy: frame-ancestors *` instead of X-Frame-Options. This is more flexible and modern.

### 2. reCAPTCHA Error
**Error:** `Uncaught (in promise) Error: Invalid site key or not loaded in api.js: 6LdrDJcUAAAAACcdNn8sP08jQNjxV6DMeAd0nxm2`

**Root Cause:** This error occurs on `www.onlinetestplus.com` (the embedding site) where reCAPTCHA is loaded. The site key needs domain whitelisting in Google reCAPTCHA Console.

**Important:** This is NOT an issue with our widget code. The error is from the embedding website's reCAPTCHA configuration.

**Required Action (for website owner):**
1. Go to [Google reCAPTCHA Admin Console](https://www.google.com/recaptcha/admin)
2. Find the site key: `6LdrDJcUAAAAACcdNn8sP08jQNjxV6DMeAd0nxm2`
3. Add the following domains to the **Authorized domains** list:
   - `www.onlinetestplus.com`
   - `onlinetestplus.com`
   - `onlinetestplus.com` (without www, if needed)
4. Save changes and wait a few minutes for propagation
5. Verify the reCAPTCHA version matches usage (v2 vs v3)

**Note:** If using reCAPTCHA v3, ensure the script is loaded with:
```html
<script src="https://www.google.com/recaptcha/api.js?render=6LdrDJcUAAAAACcdNn8sP08jQNjxV6DMeAd0nxm2"></script>
```

## 📝 Deployment Checklist

After making these changes, ensure:

1. ✅ `.htaccess` file is deployed to SiteGround server root
2. ✅ `_headers` file is deployed to Netlify/Vercel (if using those platforms)
3. ✅ Clear all CDN/server caches:
   - SiteGround cache
   - Cloudflare cache (if using)
   - Browser cache (test in incognito)
4. ✅ ReCAPTCHA domains are whitelisted in Google Console (if applicable)
5. ✅ Widget script is loaded from `https://test.amrobotai.com/widget-loader.js`
6. ✅ Iframe src points to `https://test.amrobotai.com/widget/{bot-id}`

## 🔧 Testing

Test the widget embedding:

1. Open browser DevTools → Network tab
2. Load a page with the widget embedded
3. Check response headers for `/widget/*` routes:
   - Should NOT have `X-Frame-Options: SAMEORIGIN` or `DENY`
   - Should have `Content-Security-Policy: frame-ancestors *`
4. Verify widget loads in iframe without errors
5. Check console for any remaining errors

## 🚨 SiteGround-Specific Notes

If issues persist on SiteGround:

1. **Check SiteGround Optimizer:** The caching plugin might be overriding headers
   - Clear all caches in SiteGround Optimizer
   - Disable "Disable Emojis" if it affects headers

2. **Check Server-Level Settings:**
   - Contact SiteGround support if server-level X-Frame-Options is set
   - Ask them to remove X-Frame-Options for `/widget/*` routes

3. **Verify .htaccess is Working:**
   - Check if `mod_headers` is enabled
   - Test by adding a test header and verifying it appears in response

## 📚 Additional Resources

- [MDN: X-Frame-Options](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Frame-Options)
- [MDN: Content-Security-Policy frame-ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/frame-ancestors)
- [Google reCAPTCHA Admin](https://www.google.com/recaptcha/admin)

