import React, { useState } from 'react';
import { Image, ImageBackground, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../contexts/AuthContext';
import { C } from '../theme/colors';
import { AText, Button, Card, ErrorText, Field } from '../components/UI';

export function LoginScreen() {
  const { width, height } = useWindowDimensions();
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const compact = width < 390 || height < 650;
  const isLandscape = width > height;

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      await login(username.trim(), password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر تسجيل الدخول');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground
      source={isLandscape
        ? require('../assets/floral/login-landscape.jpg')
        : require('../assets/floral/login-portrait.jpg')}
      resizeMode="cover"
      style={styles.fullScreenBackground}
      imageStyle={styles.backgroundImage}
      accessible={false}
    >
      {/* SafeAreaView only insets the form; the wallpaper extends behind system insets. */}
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <StatusBar style="dark" translucent backgroundColor="transparent" />

        <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            { paddingHorizontal: width < 360 ? 14 : 22, paddingVertical: compact ? 22 : 38 },
          ]}
        >
          <Card
            style={[
              styles.card,
              { maxWidth: width >= 700 ? 480 : 450, padding: compact ? 19 : 26 },
            ]}
          >
            <View style={styles.heading}>
              <Image
                source={require('../assets/brand/alwan-logo.png')}
                resizeMode="contain"
                style={{ width: compact ? 104 : 118, height: compact ? 104 : 118 }}
                accessible
                accessibilityLabel="شعار علوان للعطور"
              />
              <AText color={C.gold} size={10} style={styles.english}>
                ALWAN PERFUMES
              </AText>
            </View>

            <View style={styles.description}>
              <AText size={14} weight="bold">تسجيل دخول صاحب المحل</AText>
              <AText size={10} color={C.muted}>
                أدخل بيانات الحساب للوصول إلى لوحة الإدارة.
              </AText>
            </View>

            <View style={styles.fields}>
              <Field
                label="اسم المستخدم"
                value={username}
                onChangeText={setUsername}
                placeholder="اسم المستخدم"
                style={styles.fixedField}
              />
              <Field
                label="كلمة المرور"
                value={password}
                onChangeText={setPassword}
                secure
                placeholder="••••••••"
                style={styles.fixedField}
              />
            </View>
            <ErrorText message={error} />
            <Button
              title="دخول إلى لوحة الإدارة"
              loading={loading}
              disabled={!username.trim() || !password}
              onPress={submit}
            />
            <AText size={10} color={C.muted} style={styles.center}>
              الحساب مخصص لصاحب المحل فقط. لا يحتاج الزبائن إلى تسجيل دخول.
            </AText>
          </Card>
        </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  fullScreenBackground: { flex: 1, width: '100%', height: '100%', backgroundColor: C.background },
  backgroundImage: { width: '100%', height: '100%' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  card: {
    width: '100%',
    borderRadius: 24,
    backgroundColor: C.paper,
    gap: 15,
    borderWidth: 1,
    borderColor: C.line,
  },
  heading: { alignItems: 'center', gap: 7, paddingBottom: 3 },
  center: { textAlign: 'center' },
  english: { textAlign: 'center', letterSpacing: 0.7 },
  description: { gap: 4 },
  fields: { width: '100%', gap: 16 },
  fixedField: { flexGrow: 0, flexShrink: 0 },
});
