# Alwan WhatsApp PDF sharing

Local Android Expo module, autolinked from mobile/modules. No npm dependency or lockfile change is required. Only PDF files created in the app's Print cache can be shared through the private FileProvider. Android ACTION_SEND targets WhatsApp (or Business if unavailable) with the registered international phone as its recipient hint. This hint is not an official guaranteed WhatsApp contract; verify the recipient before tapping Send. Expo Go does not contain this native module. Rebuild the APK to test.

Verification: run npm run typecheck, npx expo-doctor, npx expo-modules-autolinking resolve --platform android, and build/install the Android APK. Test existing and unsaved WhatsApp contacts and repeated shares, with personal WhatsApp and Business separately. No message is sent automatically.
