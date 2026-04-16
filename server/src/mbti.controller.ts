import { LLMClient, Config } from 'coze-coding-dev-sdk';
import { Controller, Post, Body } from '@nestjs/common';

interface AnalyzeTextDto {
  text: string;
}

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

@Controller('mbti')
export class MBTIController {
  private llmClient: LLMClient;

  constructor() {
    const config = new Config();
    this.llmClient = new LLMClient(config);
  }

  @Post('analyze')
  async analyzeText(@Body() dto: AnalyzeTextDto): Promise<{ code: number; msg: string; data: MBTIResult }> {
    const { text } = dto;

    if (!text || text.trim().length < 10) {
      return {
        code: 400,
        msg: '文字内容太短',
        data: null as unknown as MBTIResult,
      };
    }

    const systemPrompt = `你是一个专业的MBTI人格分析专家。根据用户提供的文字内容，分析其MBTI人格类型。

请严格按照以下JSON格式返回分析结果（不要包含任何其他内容，只返回JSON）：

{
  "type": "四个字母的MBTI类型，如INTJ",
  "name": "该类型的中文名称，如\"建筑师\"",
  "description": "对该类型的简要描述，50-80字",
  "dimensions": {
    "EI": {"E": 数字0-100, "I": 数字0-100, "label": "外向-内向"},
    "SN": {"S": 数字0-100, "N": 数字0-100, "label": "实感-直觉"},
    "TF": {"T": 数字0-100, "F": 数字0-100, "label": "思考-情感"},
    "JP": {"J": 数字0-100, "P": 数字0-100, "label": "判断-知觉"}
  },
  "traits": ["核心特质1", "核心特质2", "核心特质3", "核心特质4"],
  "career": ["适合职业1", "适合职业2", "适合职业3"],
  "relationship": "人际相处建议，80-120字"
}

MBTI类型参考：
- INTJ(建筑师)、INTP(逻辑学家)、ENTJ(指挥官)、ENTP(辩论家)
- INFJ(提倡者)、INFP(调停者)、ENFJ(主人公)、ENFP(竞选者)
- ISTJ(物流师)、ISFJ(守卫者)、ESTJ(总经理)、ESFJ(执政官)
- ISTP(鉴赏家)、ISFP(探险家)、ESTP(企业家)、ESFP(表演者)

请分析以下文字内容，只返回JSON，不要有其他内容：`;

    try {
      const messages = [
        { role: 'system' as const, content: systemPrompt },
        { role: 'user' as const, content: text },
      ];

      const response = await this.llmClient.invoke(messages, {
        model: 'doubao-seed-2-0-lite-260215',
        temperature: 0.7,
      });

      let resultText = response.content.trim();
      
      // 尝试解析JSON
      let result: MBTIResult;
      try {
        // 尝试提取JSON（可能有markdown代码块）
        const jsonMatch = resultText.match(/```json\n([\s\S]*?)\n```/) || 
                         resultText.match(/```\n?([\s\S]*?)\n?```/) ||
                         [null, resultText];
        const jsonStr = jsonMatch[1] || resultText;
        result = JSON.parse(jsonStr);
      } catch {
        // 如果JSON解析失败，尝试修复常见问题
        resultText = resultText.replace(/'/g, '"')
                                .replace(/(\w+):/g, '"$1":')
                                .replace(/:(\w+)/g, ':"$1"');
        try {
          result = JSON.parse(resultText);
        } catch {
          // 返回默认结果
          result = this.getDefaultResult();
        }
      }

      // 验证类型有效性
      const validTypes = ['INTJ', 'INTP', 'ENTJ', 'ENTP', 'INFJ', 'INFP', 'ENFJ', 'ENFP',
                         'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ', 'ISTP', 'ISFP', 'ESTP', 'ESFP'];
      if (!validTypes.includes(result.type)) {
        result = this.getDefaultResult();
      }

      return {
        code: 200,
        msg: '分析成功',
        data: result,
      };
    } catch (error) {
      console.error('MBTI分析错误:', error);
      return {
        code: 500,
        msg: '分析失败，请稍后重试',
        data: this.getDefaultResult(),
      };
    }
  }

  private getDefaultResult(): MBTIResult {
    return {
      type: 'INFJ',
      name: '提倡者',
      description: '富有想象力和理想主义，具有强烈的价值观和道德观，善于倾听和理解他人，是天生的治愈者和领路人。',
      dimensions: {
        EI: { E: 30, I: 70, label: '内向-外向' },
        SN: { S: 35, N: 65, label: '实感-直觉' },
        TF: { T: 40, F: 60, label: '思考-情感' },
        JP: { J: 55, P: 45, label: '判断-知觉' },
      },
      traits: ['理想主义', '富有同理心', '创造力强', '有洞察力'],
      career: ['心理咨询师', '作家', '社会工作者', '人力资源专家'],
      relationship: '提倡者型人格重视深度关系，善于倾听和支持。在相处时，请给予足够的私人空间，尊重他们的价值观，通过真诚的交流建立信任。',
    };
  }
}
