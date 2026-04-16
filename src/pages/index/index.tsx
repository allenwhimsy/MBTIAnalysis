import { View, Text } from '@tarojs/components';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Brain, Copy, Check, Sparkles, RefreshCw } from 'lucide-react-taro';
import { Network } from '@/network';
import Taro from '@tarojs/taro';
import './index.css';

interface MBTIResult {
  type: string;
  name: string;
  description: string;
  dimensions: {
    EI: { E: number; I: number; label: string };
    SN: { S: number; N: number; label: string };
    TF: { T: number; F: number; label: string };
    JP: { J: number; P: number; label: string };
  };
  traits: string[];
  career: string[];
  relationship: string;
}

const MBTIPage = () => {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MBTIResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const analyzeText = async () => {
    if (!text.trim()) {
      setError('请输入一段文字进行分析');
      return;
    }
    if (text.length < 20) {
      setError('请输入至少20个字符的文字，以便更准确分析');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      console.log('请求MBTI分析:', { text: text.substring(0, 100) + '...' });
      const res = await Network.request({
        url: '/api/mbti/analyze',
        method: 'POST',
        data: { text },
      });
      console.log('MBTI分析响应:', res.data);

      if (res.data && res.data.data) {
        setResult(res.data.data);
      } else {
        setError('分析失败，请重试');
      }
    } catch (err: any) {
      console.error('MBTI分析错误:', err);
      setError(err?.message || '网络错误，请检查网络连接');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = async () => {
    const shareUrl = `pages/index/index?mbti=${result?.type || ''}&name=${encodeURIComponent(result?.name || '')}`;
    const fullUrl = `${Taro.getEnv() === Taro.ENV_TYPE.WEAPP ? '' : 'https://your-app.coze.cn/'}${shareUrl}`;

    try {
      await Taro.setClipboardData({
        data: fullUrl,
        success: () => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        },
      });
    } catch (err) {
      console.error('复制失败:', err);
    }
  };

  const handleReset = () => {
    setText('');
    setResult(null);
    setError('');
    setCopied(false);
  };

  const getMBTITypeColor = (type: string) => {
    const colors: Record<string, string> = {
      'INTJ': 'bg-purple-500',
      'INTP': 'bg-indigo-500',
      'ENTJ': 'bg-violet-600',
      'ENTP': 'bg-fuchsia-500',
      'INFJ': 'bg-teal-500',
      'INFP': 'bg-emerald-500',
      'ENFJ': 'bg-green-500',
      'ENFP': 'bg-lime-500',
      'ISTJ': 'bg-cyan-500',
      'ISFJ': 'bg-sky-500',
      'ESTJ': 'bg-blue-500',
      'ESFJ': 'bg-cyan-500',
      'ISTP': 'bg-gray-500',
      'ISFP': 'bg-slate-500',
      'ESTP': 'bg-zinc-500',
      'ESFP': 'bg-neutral-500',
    };
    return colors[type] || 'bg-primary';
  };

  const renderDimensionBar = (label: string, leftVal: number, rightVal: number, leftLabel: string, rightLabel: string) => {
    const total = leftVal + rightVal;
    const leftPercent = total > 0 ? (leftVal / total) * 100 : 50;

    return (
      <View className="mb-4">
        <View className="flex justify-between text-sm mb-1">
          <Text className="block text-muted-foreground">{leftLabel} ({leftVal}%)</Text>
          <Text className="block font-semibold text-foreground">{label}</Text>
          <Text className="block text-muted-foreground">{rightLabel} ({rightVal}%)</Text>
        </View>
        <View className="h-3 bg-gray-100 rounded-full overflow-hidden">
          <View
            className={`h-full ${getMBTITypeColor(result?.type || '')} transition-all duration-500`}
            style={{ width: `${leftPercent}%` }}
          />
        </View>
      </View>
    );
  };

  return (
    <View className="min-h-screen bg-gradient-to-b from-purple-50 to-pink-50 pb-8">
      {/* Header */}
      <View className="bg-white pt-12 pb-6 px-4 shadow-sm">
        <View className="flex items-center justify-center gap-2 mb-2">
          <Brain size={28} color="#8b5cf6" />
          <Text className="block text-2xl font-bold text-purple-600">MBTI 文字分析</Text>
        </View>
        <Text className="block text-center text-gray-500 text-sm">
          输入你的文字，AI 将为你分析 MBTI 人格类型
        </Text>
      </View>

      {/* Input Section */}
      {!result ? (
        <View className="px-4 mt-6">
          <Card className="shadow-lg border-0">
            <CardContent className="p-5">
              <Text className="block text-base font-semibold text-foreground mb-3">
                请输入一段你写的文字
              </Text>
              <Text className="block text-sm text-muted-foreground mb-3">
                可以是日记、微博、朋友圈、说说、心情随笔等...
              </Text>

              <View className="bg-gray-50 rounded-2xl p-1">
                <Textarea
                  style={{ width: '100%', minHeight: '160px', backgroundColor: 'transparent', padding: '12px' }}
                  placeholder="在这里输入你写的文字..."
                  maxlength={2000}
                  value={text}
                  onInput={(e: any) => setText(e.detail.value)}
                />
              </View>

              <View className="flex justify-between items-center mt-3">
                <Text className="block text-xs text-muted-foreground">
                  {text.length}/2000 字符
                </Text>
              </View>

              <View className="mt-3 p-3 bg-red-50 rounded-xl">
                  <Text className="block text-sm text-red-600">{error}</Text>
                </View>

              <View className="mt-5 flex gap-3">
                <Button
                  className="flex-1 h-12 text-base font-medium"
                  onClick={analyzeText}
                  disabled={loading}
                >
                  {loading ? (
                    <View className="flex items-center gap-2">
                      <View className="animate-spin">
                        <Sparkles size={18} color="#ffffff" />
                      </View>
                      <Text className="block text-primary-foreground">分析中...</Text>
                    </View>
                  ) : (
                    <View className="flex items-center gap-2">
                      <Brain size={18} color="#ffffff" />
                      <Text className="block text-primary-foreground">开始分析</Text>
                    </View>
                  )}
                </Button>
              </View>
            </CardContent>
          </Card>

          {/* Tips */}
          <Card className="mt-4 shadow-sm bg-white bg-opacity-60">
            <CardContent className="p-4">
              <Text className="block text-sm font-semibold text-foreground mb-2">分析小贴士</Text>
              <View className="text-sm text-muted-foreground space-y-1">
                <Text className="block">- 输入越多文字，分析越准确</Text>
                <Text className="block">- 可以是你的日记、随笔、社交媒体动态</Text>
                <Text className="block">- 包含日常表达和观点的内容更佳</Text>
              </View>
            </CardContent>
          </Card>
        </View>
      ) : (
        /* Result Section */
        <View className="px-4 mt-6">
          {/* MBTI Type Card */}
          <Card className="shadow-xl border-0 overflow-hidden">
            <View className={`${getMBTITypeColor(result.type)} h-2`} />
            <CardContent className="p-6 text-center">
              <Text className="block text-sm text-muted-foreground mb-2">你的 MBTI 类型是</Text>
              <Text className="block text-5xl font-bold text-foreground mb-2 tracking-wider">
                {result.type}
              </Text>
              <Text className="block text-xl font-medium text-purple-600 mb-4">
                {result.name}
              </Text>
              <Text className="block text-sm text-muted-foreground leading-relaxed">
                {result.description}
              </Text>
            </CardContent>
          </Card>

          {/* Dimensions Chart */}
          <Card className="mt-4 shadow-lg border-0">
            <CardContent className="p-5">
              <Text className="block text-base font-semibold text-foreground mb-4">
                性格维度分析
              </Text>

              {renderDimensionBar(
                '外向 - 内向',
                result.dimensions.EI.E,
                result.dimensions.EI.I,
                '外向 E',
                '内向 I'
              )}
              {renderDimensionBar(
                '实感 - 直觉',
                result.dimensions.SN.S,
                result.dimensions.SN.N,
                '实感 S',
                '直觉 N'
              )}
              {renderDimensionBar(
                '思考 - 情感',
                result.dimensions.TF.T,
                result.dimensions.TF.F,
                '思考 T',
                '情感 F'
              )}
              {renderDimensionBar(
                '判断 - 知觉',
                result.dimensions.JP.J,
                result.dimensions.JP.P,
                '判断 J',
                '知觉 P'
              )}
            </CardContent>
          </Card>

          {/* Traits */}
          <Card className="mt-4 shadow-lg border-0">
            <CardContent className="p-5">
              <Text className="block text-base font-semibold text-foreground mb-3">
                核心特质
              </Text>
              <View className="flex flex-wrap gap-2">
                {result.traits.map((trait, index) => (
                  <View
                    key={index}
                    className="px-3 py-2 bg-purple-50 rounded-full border border-purple-200"
                  >
                    <Text className="block text-sm text-purple-700">{trait}</Text>
                  </View>
                ))}
              </View>
            </CardContent>
          </Card>

          {/* Career */}
          <Card className="mt-4 shadow-lg border-0">
            <CardContent className="p-5">
              <Text className="block text-base font-semibold text-foreground mb-3">
                适合职业
              </Text>
              <View className="flex flex-wrap gap-2">
                {result.career.map((career, index) => (
                  <View
                    key={index}
                    className="px-3 py-2 bg-green-50 rounded-full border border-green-200"
                  >
                    <Text className="block text-sm text-green-700">{career}</Text>
                  </View>
                ))}
              </View>
            </CardContent>
          </Card>

          {/* Relationship */}
          <Card className="mt-4 shadow-lg border-0">
            <CardContent className="p-5">
              <Text className="block text-base font-semibold text-foreground mb-3">
                人际相处建议
              </Text>
              <Text className="block text-sm text-muted-foreground leading-relaxed">
                {result.relationship}
              </Text>
            </CardContent>
          </Card>

          {/* Share Section */}
          <Card className="mt-4 shadow-lg border-0 bg-gradient-to-r from-purple-50 to-pink-50">
            <CardContent className="p-5">
              <Text className="block text-base font-semibold text-foreground mb-3 text-center">
                分享你的 MBTI 结果
              </Text>
              <View className="flex flex-col gap-3">
                <Button
                  className="w-full h-12"
                  variant={copied ? 'secondary' : 'default'}
                  onClick={handleCopyLink}
                >
                  <View className="flex items-center gap-2">
                    {copied ? <Check size={18} color="#ffffff" /> : <Copy size={18} color="#ffffff" />}
                    <Text className="block text-primary-foreground">
                      {copied ? '已复制到剪贴板' : '复制分享链接'}
                    </Text>
                  </View>
                </Button>
                <Button
                  className="w-full h-12"
                  variant="outline"
                  onClick={handleReset}
                >
                  <View className="flex items-center gap-2">
                    <RefreshCw size={18} color="#18181b" />
                    <Text className="block text-foreground">重新分析</Text>
                  </View>
                </Button>
              </View>
            </CardContent>
          </Card>
        </View>
      )}
    </View>
  );
};

export default MBTIPage;
