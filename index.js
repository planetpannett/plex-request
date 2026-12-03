// App entry. The background task must be defined before anything else runs, so
// Android can find it when it starts the app in the background (no screen
// rendered, so app/_layout.tsx is never loaded in that case).
import './utils/requestNotifications';
import 'expo-router/entry';
