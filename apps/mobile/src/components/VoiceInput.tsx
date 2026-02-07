/**
 * 语音输入组件
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Alert,
} from 'react-native';
import {
  VoiceRecognitionStream,
  addPunctuation,
  recognizeVoiceCommand,
} from '../services/voiceInput';

interface VoiceInputProps {
  onTextRecognized?: (text: string) => void;
  onCommandRecognized?: (command: string, params: string[]) => void;
}

export function VoiceInput({ onTextRecognized, onCommandRecognized }: VoiceInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [recognizedText, setRecognizedText] = useState('');
  const [pulseAnim] = useState(new Animated.Value(1));

  const recognition = new VoiceRecognitionStream();

  const startListening = () => {
    setIsListening(true);
    setRecognizedText('');

    // 脉冲动画
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ])
    ).start();

    recognition.start({
      onResult: (text) => {
        setRecognizedText(text);
      },
      onError: (error) => {
        Alert.alert('识别错误', error.message);
        stopListening();
      },
    });
  };

  const stopListening = () => {
    setIsListening(false);
    pulseAnim.stopAnimation();
    pulseAnim.setValue(1);
    recognition.stop();

    if (recognizedText) {
      // 添加标点符号
      const textWithPunctuation = addPunctuation(recognizedText);

      // 检查是否是命令
      const { command, params } = recognizeVoiceCommand(textWithPunctuation);

      if (command) {
        onCommandRecognized?.(command, params);
      } else {
        onTextRecognized?.(textWithPunctuation);
      }

      setRecognizedText('');
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.micButton}
        onPressIn={startListening}
        onPressOut={stopListening}
        activeOpacity={0.8}
      >
        <Animated.View
          style={[
            styles.micButtonInner,
            {
              transform: [{ scale: pulseAnim }],
              backgroundColor: isListening ? '#ff4444' : '#4a90e2',
            },
          ]}
        >
          <Text style={styles.micIcon}>🎤</Text>
        </Animated.View>
      </TouchableOpacity>

      <Text style={styles.instruction}>
        {isListening ? '正在聆听...' : '长按说话'}
      </Text>

      {recognizedText && (
        <View style={styles.textPreview}>
          <Text style={styles.textPreviewContent}>{recognizedText}</Text>
        </View>
      )}

      <View style={styles.tips}>
        <Text style={styles.tipsTitle}>💡 语音命令：</Text>
        <Text style={styles.tip}>• "创建笔记" - 新建笔记</Text>
        <Text style={styles.tip}>• "搜索 [关键词]" - 搜索笔记</Text>
        <Text style={styles.tip}>• 直接说话 - 转为文本</Text>
      </View>

      {!isVoiceSupported() && (
        <View style={styles.warning}>
          <Text style={styles.warningText}>
            ⚠️ 当前设备不支持语音识别
          </Text>
        </View>
      )}
    </View>
  );
}

function isVoiceSupported(): boolean {
  // 检查设备是否支持语音识别
  // React Native 需要检查 expo-speech 或原生模块
  return true; // 简化处理
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 20,
  },
  micButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  micButtonInner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  micIcon: {
    fontSize: 40,
  },
  instruction: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  textPreview: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#f0f8ff',
    borderRadius: 12,
    minWidth: '80%',
    borderLeftWidth: 3,
    borderLeftColor: '#4a90e2',
  },
  textPreviewContent: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
  },
  tips: {
    marginTop: 30,
    alignSelf: 'stretch',
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  tip: {
    fontSize: 13,
    color: '#666',
    lineHeight: 20,
    marginBottom: 4,
  },
  warning: {
    marginTop: 20,
    padding: 12,
    backgroundColor: '#fff3cd',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ffc107',
  },
  warningText: {
    fontSize: 13,
    color: '#856404',
  },
});
