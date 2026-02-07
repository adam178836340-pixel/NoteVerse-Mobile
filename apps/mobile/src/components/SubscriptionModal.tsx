import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useThemeStore } from '../stores/themeStore';
import { apiClient } from '../services/apiClient';

interface Subscription {
  tier: 'free' | 'pro';
  status: string;
  expiresAt?: string;
}

interface SubscriptionModalProps {
  visible: boolean;
  onClose: () => void;
}

export function SubscriptionModal({ visible, onClose }: SubscriptionModalProps) {
  const { colors } = useThemeStore();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) {
      loadSubscription();
    }
  }, [visible]);

  const loadSubscription = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${apiClient.baseURL}/subscription`, {
        headers: {
          'Authorization': `Bearer ${await apiClient.getToken()}`,
        },
      });
      const data = await response.json();
      setSubscription(data.subscription);
    } catch (error) {
      console.error('Failed to load subscription:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async () => {
    Alert.alert(
      '升级到 Pro',
      '确定要升级到 Pro 版吗？\n\n价格：¥99/年\n\n（开发模式：免支付）',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          onPress: async () => {
            setLoading(true);
            try {
              const response = await fetch(`${apiClient.baseURL}/subscription/upgrade`, {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${await apiClient.getToken()}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ paymentMethod: 'dev' }),
              });

              const data = await response.json();

              if (response.ok) {
                Alert.alert('成功', '已升级到 Pro 版！');
                setSubscription(data.subscription);
              } else {
                Alert.alert('失败', data.error || '升级失败');
              }
            } catch (error) {
              Alert.alert('错误', '网络请求失败');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleCancel = async () => {
    Alert.alert(
      '取消订阅',
      '确定要取消 Pro 订阅吗？到期后将恢复免费版限制。',
      [
        { text: '我再想想', style: 'cancel' },
        {
          text: '确定取消',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const response = await fetch(`${apiClient.baseURL}/subscription/cancel`, {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${await apiClient.getToken()}`,
                },
              });

              const data = await response.json();

              if (response.ok) {
                Alert.alert('已取消', '订阅已取消');
                setSubscription(data.subscription);
              } else {
                Alert.alert('失败', data.error || '取消失败');
              }
            } catch (error) {
              Alert.alert('错误', '网络请求失败');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={[styles.modal, { backgroundColor: colors.background.primary }]}>
          <View style={styles.header}>
            <Text style={[styles.headerTitle, { color: colors.text.primary }]}>
              订阅方案
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={[styles.closeButton, { color: colors.text.secondary }]}>
                关闭
              </Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.primary[600]} />
            </View>
          ) : (
            <ScrollView style={styles.content}>
              {/* 当前状态 */}
              <View style={[styles.currentPlan, { backgroundColor: colors.background.secondary }]}>
                <Text style={[styles.currentPlanLabel, { color: colors.text.secondary }]}>
                  当前方案
                </Text>
                <Text style={[styles.currentPlanTier, { color: colors.text.primary }]}>
                  {subscription?.tier === 'pro' ? '🌟 Pro 版' : '🆓 免费版'}
                </Text>
                {subscription?.tier === 'pro' && subscription.expiresAt && (
                  <Text style={[styles.expiryText, { color: colors.text.tertiary }]}>
                    到期时间：{new Date(subscription.expiresAt).toLocaleDateString()}
                  </Text>
                )}
              </View>

              {/* 免费版 */}
              <View style={[styles.planCard, { borderColor: colors.border.light }]}>
                <Text style={[styles.planTitle, { color: colors.text.primary }]}>
                  免费版
                </Text>
                <Text style={[styles.planPrice, { color: colors.text.secondary }]}>
                  ¥0
                </Text>
                <View style={styles.features}>
                  <Text style={[styles.feature, { color: colors.text.secondary }]}>
                    ✓ 最多 100 条笔记
                  </Text>
                  <Text style={[styles.feature, { color: colors.text.secondary }]}>
                    ✓ 基础知识图谱
                  </Text>
                  <Text style={[styles.feature, { color: colors.text.secondary }]}>
                    ✓ 云端同步
                  </Text>
                  <Text style={[styles.feature, { color: colors.text.secondary }]}>
                    ✓ AI 分析（每天 10 次）
                  </Text>
                </View>
              </View>

              {/* Pro 版 */}
              <View style={[styles.planCard, styles.proPlan, {
                borderColor: colors.primary[600],
                backgroundColor: colors.primary[50]
              }]}>
                <View style={styles.proHeader}>
                  <Text style={[styles.planTitle, { color: colors.primary[600] }]}>
                    Pro 版
                  </Text>
                  <View style={[styles.badge, { backgroundColor: colors.primary[600] }]}>
                    <Text style={[styles.badgeText, { color: colors.text.inverse }]}>
                      推荐
                    </Text>
                  </View>
                </View>
                <Text style={[styles.planPrice, { color: colors.primary[600] }]}>
                  ¥99 / 年
                </Text>
                <View style={styles.features}>
                  <Text style={[styles.feature, { color: colors.text.primary }]}>
                    ✓ 无限笔记
                  </Text>
                  <Text style={[styles.feature, { color: colors.text.primary }]}>
                    ✓ 高级 3D 知识宇宙
                  </Text>
                  <Text style={[styles.feature, { color: colors.text.primary }]}>
                    ✓ 实时协作编辑
                  </Text>
                  <Text style={[styles.feature, { color: colors.text.primary }]}>
                    ✓ 无限 AI 分析
                  </Text>
                  <Text style={[styles.feature, { color: colors.text.primary }]}>
                    ✓ 笔记加密
                  </Text>
                  <Text style={[styles.feature, { color: colors.text.primary }]}>
                    ✓ 优先客服支持
                  </Text>
                </View>

                {subscription?.tier === 'free' ? (
                  <TouchableOpacity
                    style={[styles.upgradeButton, { backgroundColor: colors.primary[600] }]}
                    onPress={handleUpgrade}
                  >
                    <Text style={[styles.upgradeButtonText, { color: colors.text.inverse }]}>
                      立即升级
                    </Text>
                  </TouchableOpacity>
                ) : subscription?.status === 'active' ? (
                  <TouchableOpacity
                    style={[styles.cancelButton, { borderColor: colors.error[600] }]}
                    onPress={handleCancel}
                  >
                    <Text style={[styles.cancelButtonText, { color: colors.error[600] }]}>
                      取消订阅
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modal: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    fontSize: 16,
  },
  loadingContainer: {
    padding: 60,
    alignItems: 'center',
  },
  content: {
    padding: 20,
  },
  currentPlan: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  currentPlanLabel: {
    fontSize: 14,
    marginBottom: 4,
  },
  currentPlanTier: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  expiryText: {
    fontSize: 12,
    marginTop: 4,
  },
  planCard: {
    borderWidth: 2,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  proPlan: {
    borderWidth: 3,
  },
  proHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  planTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  badge: {
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  planPrice: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  features: {
    marginTop: 8,
  },
  feature: {
    fontSize: 15,
    marginBottom: 8,
    lineHeight: 22,
  },
  upgradeButton: {
    marginTop: 16,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  upgradeButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    marginTop: 16,
    height: 48,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
