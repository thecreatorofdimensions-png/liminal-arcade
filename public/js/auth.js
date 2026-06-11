// Client-Side JWT Engine
// Fully functional base64url and cryptographic signature simulation

const JWT_SECRET = "liminal_arcade_secret_key_1970";

const JWT = {
  // Helper to convert string to Base64Url
  utf8ToBase64Url(str) {
    const base64 = btoa(unescape(encodeURIComponent(str)));
    return base64.replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  },

  // Helper to convert Base64Url to string
  base64UrlToUtf8(str) {
    let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
      base64 += '=';
    }
    return decodeURIComponent(escape(atob(base64)));
  },

  // Simple, robust custom hashing function to sign data synchronously
  // (mimics HMAC-SHA256 for validation without needing async WebCrypto)
  generateSignature(data, secret) {
    let hash = 0;
    const combined = data + secret;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return this.utf8ToBase64Url(hash.toString(16));
  },

  // Generate JWT Token: header.payload.signature
  sign(payload, secret = JWT_SECRET) {
    const header = {
      alg: "HS256",
      typ: "JWT"
    };

    const headerStr = this.utf8ToBase64Url(JSON.stringify(header));
    const payloadStr = this.utf8ToBase64Url(JSON.stringify(payload));
    const signatureStr = this.generateSignature(headerStr + "." + payloadStr, secret);

    return `${headerStr}.${payloadStr}.${signatureStr}`;
  },

  // Verify JWT Token and return payload if valid, otherwise return null
  verify(token, secret = JWT_SECRET) {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;

      const [headerStr, payloadStr, signatureStr] = parts;
      const expectedSignature = this.generateSignature(headerStr + "." + payloadStr, secret);

      if (signatureStr !== expectedSignature) {
        console.warn("JWT Signature verification failed.");
        return null;
      }

      const payload = JSON.parse(this.base64UrlToUtf8(payloadStr));
      
      // Check expiration if set
      if (payload.exp && Date.now() > payload.exp) {
        console.warn("JWT has expired.");
        return null;
      }

      return payload;
    } catch (e) {
      console.error("JWT verification error:", e);
      return null;
    }
  }
};
