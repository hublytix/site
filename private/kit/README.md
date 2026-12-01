Encrypted kit blobs, not the readable kit.

Each `.enc` file is AES-256-GCM: magic `HXK1` (4 bytes), IV (12 bytes),
auth tag (16 bytes), then ciphertext. The Node function decrypts them in
memory with the `KIT_KEY` environment variable (base64 of a 32-byte key)
after Razorpay confirms payment.

Do not commit plaintext kit files or the key.
