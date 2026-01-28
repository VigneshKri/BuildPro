import { logger } from './logger';

// AI Model Configuration Service
// Supports: Local LLM (Ollama), Claude API, ChatGPT API

class AIModelService {
  constructor() {
    this.currentModel = this.loadModelConfig();
  }

  // Available AI models
  static MODELS = {
    LOCAL_OLLAMA: {
      id: 'local_ollama',
      name: 'Local LLM (Ollama)',
      provider: 'ollama',
      description: 'Run AI locally using Ollama - No API key required',
      requiresApiKey: false,
      baseUrl: 'http://localhost:11434',
      defaultModel: 'llama2',
      icon: '🖥️'
    },
    CLAUDE: {
      id: 'claude',
      name: 'Claude (Anthropic)',
      provider: 'anthropic',
      description: 'Powerful AI by Anthropic - Requires API key',
      requiresApiKey: true,
      baseUrl: 'https://api.anthropic.com/v1',
      defaultModel: 'claude-3-sonnet-20240229',
      icon: '🤖'
    },
    CHATGPT: {
      id: 'chatgpt',
      name: 'ChatGPT (OpenAI)',
      provider: 'openai',
      description: 'GPT models by OpenAI - Requires API key',
      requiresApiKey: true,
      baseUrl: 'https://api.openai.com/v1',
      defaultModel: 'gpt-4-turbo-preview',
      icon: '💬'
    },
    BUILT_IN: {
      id: 'built_in',
      name: 'Built-in Analysis',
      provider: 'local',
      description: 'Use built-in algorithms - No external API needed',
      requiresApiKey: false,
      baseUrl: null,
      defaultModel: null,
      icon: '⚡'
    }
  };

  // Ollama available models
  static OLLAMA_MODELS = [
    'llama2',
    'llama2:13b',
    'llama2:70b',
    'codellama',
    'mistral',
    'mixtral',
    'neural-chat',
    'starling-lm',
    'phi',
    'orca-mini',
    'vicuna'
  ];

  // Claude available models
  static CLAUDE_MODELS = [
    'claude-3-opus-20240229',
    'claude-3-sonnet-20240229',
    'claude-3-haiku-20240307',
    'claude-2.1',
    'claude-2.0'
  ];

  // ChatGPT available models
  static CHATGPT_MODELS = [
    'gpt-4-turbo-preview',
    'gpt-4',
    'gpt-4-32k',
    'gpt-3.5-turbo',
    'gpt-3.5-turbo-16k'
  ];

  loadModelConfig() {
    try {
      const saved = localStorage.getItem('ai_model_config');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (error) {
      logger.error('Failed to load AI model config', error);
    }
    
    // Default to built-in analysis
    return {
      modelId: 'built_in',
      provider: 'local',
      selectedModel: null,
      apiKey: null,
      baseUrl: null,
      customSettings: {}
    };
  }

  saveModelConfig(config) {
    try {
      localStorage.setItem('ai_model_config', JSON.stringify(config));
      this.currentModel = config;
      logger.info('AI model config saved', { modelId: config.modelId });
      return true;
    } catch (error) {
      logger.error('Failed to save AI model config', error);
      return false;
    }
  }

  getCurrentConfig() {
    return this.currentModel;
  }

  getModelInfo(modelId) {
    return Object.values(AIModelService.MODELS).find(m => m.id === modelId);
  }

  getAllModels() {
    return Object.values(AIModelService.MODELS);
  }

  getAvailableSubModels(modelId) {
    switch (modelId) {
      case 'local_ollama':
        return AIModelService.OLLAMA_MODELS;
      case 'claude':
        return AIModelService.CLAUDE_MODELS;
      case 'chatgpt':
        return AIModelService.CHATGPT_MODELS;
      default:
        return [];
    }
  }

  setModel(modelId, options = {}) {
    const modelInfo = this.getModelInfo(modelId);
    if (!modelInfo) {
      throw new Error(`Unknown model: ${modelId}`);
    }

    const config = {
      modelId,
      provider: modelInfo.provider,
      selectedModel: options.selectedModel || modelInfo.defaultModel,
      apiKey: options.apiKey || null,
      baseUrl: options.baseUrl || modelInfo.baseUrl,
      customSettings: options.customSettings || {}
    };

    return this.saveModelConfig(config);
  }

  // Validate API key format
  validateApiKey(modelId, apiKey) {
    if (!apiKey) return false;

    switch (modelId) {
      case 'claude':
        return apiKey.startsWith('sk-ant-') && apiKey.length > 20;
      case 'chatgpt':
        return apiKey.startsWith('sk-') && apiKey.length > 20;
      default:
        return true;
    }
  }

  // Test connection to the AI provider
  async testConnection() {
    const config = this.currentModel;
    
    try {
      switch (config.provider) {
        case 'ollama':
          return await this.testOllamaConnection(config);
        case 'anthropic':
          return await this.testClaudeConnection(config);
        case 'openai':
          return await this.testChatGPTConnection(config);
        case 'local':
          return { success: true, message: 'Built-in analysis is always available' };
        default:
          return { success: false, message: 'Unknown provider' };
      }
    } catch (error) {
      logger.error('Connection test failed', error);
      return { success: false, message: error.message };
    }
  }

  async testOllamaConnection(config) {
    try {
      const response = await fetch(`${config.baseUrl}/api/tags`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (response.ok) {
        const data = await response.json();
        return { 
          success: true, 
          message: `Connected to Ollama. Available models: ${data.models?.length || 0}`,
          models: data.models?.map(m => m.name) || []
        };
      }
      return { success: false, message: 'Failed to connect to Ollama' };
    } catch (error) {
      return { success: false, message: `Ollama not running: ${error.message}` };
    }
  }

  async testClaudeConnection(config) {
    if (!config.apiKey) {
      return { success: false, message: 'API key required for Claude' };
    }

    try {
      const response = await fetch(`${config.baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': config.apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: config.selectedModel,
          max_tokens: 10,
          messages: [{ role: 'user', content: 'test' }]
        })
      });

      if (response.ok || response.status === 400) {
        return { success: true, message: 'Claude API key is valid' };
      }
      return { success: false, message: 'Invalid Claude API key' };
    } catch (error) {
      return { success: false, message: `Claude connection failed: ${error.message}` };
    }
  }

  async testChatGPTConnection(config) {
    if (!config.apiKey) {
      return { success: false, message: 'API key required for ChatGPT' };
    }

    try {
      const response = await fetch(`${config.baseUrl}/models`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${config.apiKey}`
        }
      });

      if (response.ok) {
        return { success: true, message: 'ChatGPT API key is valid' };
      }
      return { success: false, message: 'Invalid ChatGPT API key' };
    } catch (error) {
      return { success: false, message: `ChatGPT connection failed: ${error.message}` };
    }
  }

  // Send prompt to AI for analysis
  async sendPrompt(prompt, context = {}) {
    const config = this.currentModel;
    
    try {
      switch (config.provider) {
        case 'ollama':
          return await this.sendToOllama(prompt, context);
        case 'anthropic':
          return await this.sendToClaude(prompt, context);
        case 'openai':
          return await this.sendToChatGPT(prompt, context);
        case 'local':
          return { success: true, useBuiltIn: true };
        default:
          return { success: false, error: 'Unknown provider' };
      }
    } catch (error) {
      logger.error('AI prompt failed', error);
      return { success: false, error: error.message, useBuiltIn: true };
    }
  }

  async sendToOllama(prompt, context) {
    const config = this.currentModel;
    
    const response = await fetch(`${config.baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: config.selectedModel,
        prompt: this.buildPrompt(prompt, context),
        stream: false,
        options: {
          temperature: 0.7,
          ...config.customSettings
        }
      })
    });

    if (!response.ok) {
      throw new Error('Ollama request failed');
    }

    const data = await response.json();
    return { success: true, response: data.response };
  }

  async sendToClaude(prompt, context) {
    const config = this.currentModel;
    
    const response = await fetch(`${config.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: config.selectedModel,
        max_tokens: 2048,
        messages: [{
          role: 'user',
          content: this.buildPrompt(prompt, context)
        }]
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Claude request failed');
    }

    const data = await response.json();
    return { success: true, response: data.content[0].text };
  }

  async sendToChatGPT(prompt, context) {
    const config = this.currentModel;
    
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`
      },
      body: JSON.stringify({
        model: config.selectedModel,
        messages: [{
          role: 'system',
          content: 'You are a construction budget analysis AI assistant. Analyze data and provide insights in JSON format.'
        }, {
          role: 'user',
          content: this.buildPrompt(prompt, context)
        }],
        temperature: 0.7,
        max_tokens: 2048
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'ChatGPT request failed');
    }

    const data = await response.json();
    return { success: true, response: data.choices[0].message.content };
  }

  buildPrompt(prompt, context) {
    let fullPrompt = prompt;
    
    if (context.projects) {
      fullPrompt += `\n\nProjects Data:\n${JSON.stringify(context.projects, null, 2)}`;
    }
    
    if (context.expenses) {
      fullPrompt += `\n\nExpenses Data:\n${JSON.stringify(context.expenses, null, 2)}`;
    }
    
    if (context.inventory) {
      fullPrompt += `\n\nInventory Data:\n${JSON.stringify(context.inventory, null, 2)}`;
    }

    fullPrompt += '\n\nRespond with valid JSON containing: risks (array), insights (array), recommendations (array), and score (number 0-100).';
    
    return fullPrompt;
  }

  // Parse AI response to structured data
  parseAIResponse(responseText) {
    try {
      // Try to extract JSON from the response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return null;
    } catch (error) {
      logger.error('Failed to parse AI response', error);
      return null;
    }
  }
}

export const aiModelService = new AIModelService();
export default AIModelService;
