import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useThemeStore } from '../stores/themeStore';
import { apiClient } from '../services/apiClient';

export default function ForgotPasswordScreen() {
  const navigation = useNavigation();
  const { colors } = useThemeStore();
  const [step, setStep] = useState<'email' | 'token' | 'password'>('email');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const requestReset = async () => {
    if (!email.trim()) {
      Alert.alert('错误', '请输入邮箱');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${apiClient.baseURL}/password-reset/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        Alert.alert('成功', '重置码已发送到您的邮箱（开发模式：查看控制台）');
        setStep('token');
      } else {
        Alert.alert('错误', data.error || '发送失败');
      }
    } catch (error) {
      Alert.alert('错误', '网络请求失败');
    } finally {
      setLoading(false);
    }
  };

  const verifyToken = async () => {
    if (!token.trim() || token.length !== 6) {
      Alert.alert('错误', '请输入 6 位重置码');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${apiClient.baseURL}/password-reset/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token }),
      });

      const data = await response.json();

      if (response.ok) {
        setStep('password');
      } else {
        Alert.alert('错误', data.error || '验证码无效或已过期');
      }
    } catch (error) {
      Alert.alert('错误', '网络请求失败');
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      Alert.alert('错误', '密码至少 6 位');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('错误', '两次密码不一致');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${apiClient.baseURL}/password-reset/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token, newPassword }),
      });

      const data = await response.json();

      if (response.ok) {
        Alert.alert('成功', '密码重置成功，请登录', [
          { text: '确定', onPress: () => navigation.goBack() }
        ]);
      } else {
        Alert.alert('错误', data.error || '重置失败');
      }
    } catch (error) {
      Alert.alert('错误', '网络请求失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background.primary }]}
    >
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text.primary }]}>
          找回密码
        </Text>

        {step === 'email' && (
          <>
            <Text style={[styles.subtitle, { color: colors.text.secondary }]}>
              输入您的注册邮箱，我们将发送验证码
            </Text>
            <TextInput
              style={[styles.input, {
                backgroundColor: colors.background.secondary,
                color: colors.text.primary,
                borderColor: colors.border.light
              }]}
              placeholder="邮箱"
              placeholderTextColor={colors.text.tertiary}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary[600] }]}
              onPress={requestReset}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.text.inverse} />
              ) : (
                <Text style={[styles.buttonText, { color: colors.text.inverse }]}>
                  发送验证码
                </Text>
              )}
            </TouchableOpacity>
          </>
        )}

        {step === 'token' && (
          <>
            <Text style={[styles.subtitle, { color: colors.text.secondary }]}>
              请输入发送到 {email} 的 6 位验证码
            </Text>
            <TextInput
              style={[styles.input, {
                backgroundColor: colors.background.secondary,
                color: colors.text.primary,
                borderColor: colors.border.light,
                fontSize: 24,
                textAlign: 'center',
                letterSpacing: 8
              }]}
              placeholder="000000"
              placeholderTextColor={colors.text.tertiary}
              value={token}
              onChangeText={setToken}
              keyboardType="number-pad"
              maxLength={6}
            />
            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary[600] }]}
              onPress={verifyToken}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.text.inverse} />
              ) : (
                <Text style={[styles.buttonText, { color: colors.text.inverse }]}>
                  验证
                </Text>
              )}
            </TouchableOpacity>
          </>
        )}

        {step === 'password' && (
          <>
            <Text style={[styles.subtitle, { color: colors.text.secondary }]}>
              设置新密码
            </Text>
            <TextInput
              style={[styles.input, {
                backgroundColor: colors.background.secondary,
                color: colors.text.primary,
                borderColor: colors.border.light
              }]}
              placeholder="新密码（至少 6 位）"
              placeholderTextColor={colors.text.tertiary}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
            />
            <TextInput
              style={[styles.input, {
                backgroundColor: colors.background.secondary,
                color: colors.text.primary,
                borderColor: colors.border.light
              }]}
              placeholder="确认新密码"
              placeholderTextColor={colors.text.tertiary}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />
            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary[600] }]}
              onPress={resetPassword}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.text.inverse} />
              ) : (
                <Text style={[styles.buttonText, { color: colors.text.inverse }]}>
                  重置密码
                </Text>
              )}
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.link, { color: colors.primary[600] }]}>
            返回登录
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 24,
    textAlign: 'center',
  },
  input: {
    height: 56,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    fontSize: 16,
  },
  button: {
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  link: {
    marginTop: 24,
    fontSize: 14,
    textAlign: 'center',
  },
});
