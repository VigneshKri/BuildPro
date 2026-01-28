import React, { createContext, useContext, useState, useEffect } from 'react';
import { aiModelService } from '../services/aiModelService';
import AIModelService from '../services/aiModelService';

const AIModelContext = createContext();

export const useAIModel = () => {
  const context = useContext(AIModelContext);
  if (!context) {
    throw new Error('useAIModel must be used within an AIModelProvider');
  }
  return context;
};

export const AIModelProvider = ({ children }) => {
  const [currentConfig, setCurrentConfig] = useState(aiModelService.getCurrentConfig());
  const [connectionStatus, setConnectionStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Load saved config on mount
  useEffect(() => {
    const config = aiModelService.getCurrentConfig();
    setCurrentConfig(config);
  }, []);

  // Get all available AI models
  const getAllModels = () => {
    return aiModelService.getAllModels();
  };

  // Get available sub-models for a provider
  const getSubModels = (modelId) => {
    return aiModelService.getAvailableSubModels(modelId);
  };

  // Get current model info
  const getCurrentModelInfo = () => {
    return aiModelService.getModelInfo(currentConfig.modelId);
  };

  // Change AI model
  const changeModel = async (modelId, options = {}) => {
    setIsLoading(true);
    try {
      const success = aiModelService.setModel(modelId, options);
      if (success) {
        const newConfig = aiModelService.getCurrentConfig();
        setCurrentConfig(newConfig);
        
        // Test connection after changing
        const testResult = await aiModelService.testConnection();
        setConnectionStatus(testResult);
        
        return { success: true, connectionStatus: testResult };
      }
      return { success: false, error: 'Failed to save configuration' };
    } catch (error) {
      return { success: false, error: error.message };
    } finally {
      setIsLoading(false);
    }
  };

  // Update API key
  const updateApiKey = async (apiKey) => {
    const newConfig = {
      ...currentConfig,
      apiKey
    };
    aiModelService.saveModelConfig(newConfig);
    setCurrentConfig(newConfig);

    // Test connection with new key
    const testResult = await aiModelService.testConnection();
    setConnectionStatus(testResult);
    return testResult;
  };

  // Update selected sub-model
  const updateSelectedModel = (selectedModel) => {
    const newConfig = {
      ...currentConfig,
      selectedModel
    };
    aiModelService.saveModelConfig(newConfig);
    setCurrentConfig(newConfig);
  };

  // Update base URL (for Ollama custom URLs)
  const updateBaseUrl = (baseUrl) => {
    const newConfig = {
      ...currentConfig,
      baseUrl
    };
    aiModelService.saveModelConfig(newConfig);
    setCurrentConfig(newConfig);
  };

  // Test current connection
  const testConnection = async () => {
    setIsLoading(true);
    try {
      const result = await aiModelService.testConnection();
      setConnectionStatus(result);
      return result;
    } finally {
      setIsLoading(false);
    }
  };

  // Send prompt to AI
  const sendPrompt = async (prompt, context = {}) => {
    return await aiModelService.sendPrompt(prompt, context);
  };

  // Validate API key format
  const validateApiKey = (modelId, apiKey) => {
    return aiModelService.validateApiKey(modelId, apiKey);
  };

  // Check if current model requires API key
  const requiresApiKey = () => {
    const modelInfo = getCurrentModelInfo();
    return modelInfo?.requiresApiKey || false;
  };

  // Check if AI is properly configured
  const isConfigured = () => {
    if (currentConfig.provider === 'local') {
      return true;
    }
    
    const modelInfo = getCurrentModelInfo();
    if (modelInfo?.requiresApiKey && !currentConfig.apiKey) {
      return false;
    }
    
    return true;
  };

  const value = {
    currentConfig,
    connectionStatus,
    isLoading,
    getAllModels,
    getSubModels,
    getCurrentModelInfo,
    changeModel,
    updateApiKey,
    updateSelectedModel,
    updateBaseUrl,
    testConnection,
    sendPrompt,
    validateApiKey,
    requiresApiKey,
    isConfigured,
    MODELS: AIModelService.MODELS
  };

  return (
    <AIModelContext.Provider value={value}>
      {children}
    </AIModelContext.Provider>
  );
};

export default AIModelContext;
