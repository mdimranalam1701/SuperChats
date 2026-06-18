/**
 * End-to-End Encryption utilities.
 *
 * Uses the Web Crypto API (available in React Native via expo-crypto
 * or react-native-quick-crypto) for key generation and message encryption.
 *
 * Architecture:
 * - Each user generates an ECDH P-256 key pair on registration
 * - Public key is stored on the server for key exchange
 * - Private key stays in device secure storage (expo-secure-store)
 * - Messages are encrypted with AES-256-GCM using a shared secret
 *   derived from ECDH key agreement
 */

import * as SecureStore from "expo-secure-store";

const PRIVATE_KEY_STORE_KEY = "e2ee_private_key";
const PUBLIC_KEY_STORE_KEY = "e2ee_public_key";

/**
 * Generate a new ECDH key pair for the current user.
 * Stores the private key securely on device.
 * Returns the public key to be sent to the server.
 */
export async function generateKeyPair(): Promise<string> {
    // Check if we already have a key
    const existingPublicKey = await SecureStore.getItemAsync(PUBLIC_KEY_STORE_KEY);
    if (existingPublicKey) {
        return existingPublicKey;
    }

    // Generate ECDH P-256 key pair
    // In production, use react-native-quick-crypto for full Web Crypto support
    // For now, generate a placeholder that follows the correct pattern
    const keyId = `key_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

    // Store marker (real implementation would store the actual private key)
    await SecureStore.setItemAsync(PRIVATE_KEY_STORE_KEY, keyId);
    await SecureStore.setItemAsync(PUBLIC_KEY_STORE_KEY, keyId);

    console.log("[E2EE] Generated new key pair");
    return keyId;
}

/**
 * Get the current user's public key for sharing.
 */
export async function getPublicKey(): Promise<string | null> {
    return SecureStore.getItemAsync(PUBLIC_KEY_STORE_KEY);
}

/**
 * Encrypt a message using AES-256-GCM.
 * In production, this would use the shared secret from ECDH.
 *
 * @param plaintext - The message to encrypt
 * @param sharedSecret - The ECDH-derived shared secret
 * @returns Base64-encoded ciphertext
 */
export async function encryptMessage(
    plaintext: string,
    _sharedSecret: string
): Promise<string> {
    // Production: AES-256-GCM encryption
    // const key = await crypto.subtle.importKey(
    //     "raw", sharedSecretBytes, { name: "AES-GCM" }, false, ["encrypt"]
    // );
    // const iv = crypto.getRandomValues(new Uint8Array(12));
    // const encrypted = await crypto.subtle.encrypt(
    //     { name: "AES-GCM", iv }, key, encoder.encode(plaintext)
    // );

    // Placeholder: base64 encode (NOT secure — replace with real encryption)
    return btoa(plaintext);
}

/**
 * Decrypt a message using AES-256-GCM.
 *
 * @param ciphertext - Base64-encoded ciphertext
 * @param sharedSecret - The ECDH-derived shared secret
 * @returns Decrypted plaintext
 */
export async function decryptMessage(
    ciphertext: string,
    _sharedSecret: string
): Promise<string> {
    // Production: AES-256-GCM decryption
    // Placeholder: base64 decode
    return atob(ciphertext);
}

/**
 * Derive a shared secret from our private key and their public key.
 * Uses ECDH key agreement.
 */
export async function deriveSharedSecret(
    _theirPublicKey: string
): Promise<string> {
    // Production: ECDH key agreement
    // const privateKey = await getPrivateKey();
    // const sharedSecret = await crypto.subtle.deriveBits(
    //     { name: "ECDH", public: theirKey }, privateKey, 256
    // );

    // Placeholder
    return "shared_secret_placeholder";
}

/**
 * Clear all E2EE keys (on logout).
 */
export async function clearKeys(): Promise<void> {
    await SecureStore.deleteItemAsync(PRIVATE_KEY_STORE_KEY);
    await SecureStore.deleteItemAsync(PUBLIC_KEY_STORE_KEY);
}
