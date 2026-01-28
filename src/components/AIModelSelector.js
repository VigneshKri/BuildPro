import React, { useState, useEffect } from 'react';
import { useAIModel } from '../context/AIModelContext';
import { 
  FiCpu, FiCheck, FiX, FiRefreshCw, FiEye, FiEyeOff,
  FiSettings, FiAlertCircle, FiCheckCircle, FiServer
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import './AIModelSelector.css';

const AIModelSelector = ({ compact = false, onModelChange }) => {
  const {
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
    validateApiKey,
    requiresApiKey
  } = useAIModel();

  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [baseUrlInput, setBaseUrlInput] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState(currentConfig.modelId);
  const [selectedSubModel, setSelectedSubModel] = useState(currentConfig.selectedModel || '');

  useEffect(() => {
    setSelectedModelId(currentConfig.modelId);
    setSelectedSubModel(currentConfig.selectedModel || '');
    setApiKeyInput(currentConfig.apiKey || '');
    setBaseUrlInput(currentConfig.baseUrl || '');
  }, [currentConfig]);

  const handleModelChange = async (modelId) => {
    setSelectedModelId(modelId);
    const subModels = getSubModels(modelId);
    
    if (subModels.length > 0) {
      setSelectedSubModel(subModels[0]);
    } else {
      setSelectedSubModel('');
    }
    
    // If it's built-in or Ollama, we can change immediately
    const modelInfo = getAllModels().find(m => m.id === modelId);
    if (!modelInfo.requiresApiKey) {
      const result = await changeModel(modelId, {
        selectedModel: subModels[0] || null
      });
      
      if (result.success) {
        toast.success(`Switched to ${modelInfo.name}`);
        onModelChange && onModelChange(modelId);
      } else {
        toast.error(result.error || 'Failed to change model');
      }
    } else {
      setShowSettings(true);
    }
  };

  const handleSubModelChange = (subModel) => {
    setSelectedSubModel(subModel);
    updateSelectedModel(subModel);
  };

  const handleApiKeySubmit = async () => {
    if (!validateApiKey(selectedModelId, apiKeyInput)) {
      toast.error('Invalid API key format');
      return;
    }

    const result = await changeModel(selectedModelId, {
      selectedModel: selectedSubModel,
      apiKey: apiKeyInput
    });

    if (result.success) {
      if (result.connectionStatus?.success) {
        toast.success('Model configured and connected successfully!');
        setShowSettings(false);
        onModelChange && onModelChange(selectedModelId);
      } else {
        toast.error(result.connectionStatus?.message || 'Connection test failed');
      }
    } else {
      toast.error(result.error || 'Failed to save configuration');
    }
  };

  const handleTestConnection = async () => {
    const result = await testConnection();
    if (result.success) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
  };

  const handleBaseUrlSave = () => {
    updateBaseUrl(baseUrlInput);
    toast.success('Base URL updated');
  };

  const currentModelInfo = getCurrentModelInfo();
  const models = getAllModels();
  const subModels = getSubModels(selectedModelId);

  if (compact) {
    return (
      <div className="ai-model-selector-compact">
        <div className="compact-header">
          <span className="compact-icon">{currentModelInfo?.icon}</span>
          <select 
            value={selectedModelId}
            onChange={(e) => handleModelChange(e.target.value)}
            className="compact-select"
          >
            {models.map(model => (
              <option key={model.id} value={model.id}>
                {model.name}
              </option>
            ))}
          </select>
          <button 
            className="btn-icon"
            onClick={() => setShowSettings(!showSettings)}
            title="Settings"
          >
            <FiSettings />
          </button>
          <span className={`status-dot ${connectionStatus?.success ? 'connected' : 'disconnected'}`} />
        </div>

        {showSettings && (
          <div className="compact-settings">
            {subModels.length > 0 && (
              <div className="setting-row">
                <label>Model:</label>
                <select 
                  value={selectedSubModel}
                  onChange={(e) => handleSubModelChange(e.target.value)}
                >
                  {subModels.map(model => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </select>
              </div>
            )}

            {requiresApiKey() && (
              <div className="setting-row">
                <label>API Key:</label>
                <div className="api-key-input">
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder="Enter API key"
                  />
                  <button 
                    className="btn-icon"
                    onClick={() => setShowApiKey(!showApiKey)}
                  >
                    {showApiKey ? <FiEyeOff /> : <FiEye />}
                  </button>
                </div>
                <button 
                  className="btn btn-sm btn-primary"
                  onClick={handleApiKeySubmit}
                  disabled={isLoading}
                >
                  Save
                </button>
              </div>
            )}

            {selectedModelId === 'local_ollama' && (
              <div className="setting-row">
                <label>Ollama URL:</label>
                <input
                  type="text"
                  value={baseUrlInput}
                  onChange={(e) => setBaseUrlInput(e.target.value)}
                  placeholder="http://localhost:11434"
                />
                <button 
                  className="btn btn-sm btn-secondary"
                  onClick={handleBaseUrlSave}
                >
                  Save
                </button>
              </div>
            )}

            <button 
              className="btn btn-sm btn-outline"
              onClick={handleTestConnection}
              disabled={isLoading}
            >
              <FiRefreshCw className={isLoading ? 'spinning' : ''} />
              Test Connection
            </button>
          </div>
        )}
      </div>
    );
  }

  // Full view
  return (
    <div className="ai-model-selector">
      <div className="selector-header">
        <h3><FiCpu /> AI Model Configuration</h3>
        <p>Select the AI model to power your analysis</p>
      </div>

      <div className="model-grid">
        {models.map(model => (
          <div 
            key={model.id}
            className={`model-card ${selectedModelId === model.id ? 'selected' : ''}`}
            onClick={() => handleModelChange(model.id)}
          >
            <div className="model-icon">{model.icon}</div>
            <div className="model-info">
              <h4>{model.name}</h4>
              <p>{model.description}</p>
            </div>
            {selectedModelId === model.id && (
              <div className="selected-badge">
                <FiCheck />
              </div>
            )}
            {model.requiresApiKey && (
              <div className="requires-key-badge">
                API Key Required
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Configuration Panel */}
      <div className="config-panel">
        <h4><FiSettings /> Configuration</h4>
        
        {/* Sub-model selection */}
        {subModels.length > 0 && (
          <div className="config-section">
            <label>Select Model Variant:</label>
            <select 
              value={selectedSubModel}
              onChange={(e) => handleSubModelChange(e.target.value)}
              className="form-select"
            >
              {subModels.map(model => (
                <option key={model} value={model}>{model}</option>
              ))}
            </select>
          </div>
        )}

        {/* API Key input */}
        {getAllModels().find(m => m.id === selectedModelId)?.requiresApiKey && (
          <div className="config-section">
            <label>
              API Key:
              <span className="label-hint">
                {selectedModelId === 'claude' && '(starts with sk-ant-)'}
                {selectedModelId === 'chatgpt' && '(starts with sk-)'}
              </span>
            </label>
            <div className="api-key-group">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={`Enter your ${selectedModelId === 'claude' ? 'Anthropic' : 'OpenAI'} API key`}
                className="form-input"
              />
              <button 
                className="btn-icon"
                onClick={() => setShowApiKey(!showApiKey)}
                title={showApiKey ? 'Hide' : 'Show'}
              >
                {showApiKey ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>
        )}

        {/* Ollama URL */}
        {selectedModelId === 'local_ollama' && (
          <div className="config-section">
            <label>
              <FiServer /> Ollama Server URL:
            </label>
            <div className="url-group">
              <input
                type="text"
                value={baseUrlInput}
                onChange={(e) => setBaseUrlInput(e.target.value)}
                placeholder="http://localhost:11434"
                className="form-input"
              />
              <button 
                className="btn btn-secondary"
                onClick={handleBaseUrlSave}
              >
                Update
              </button>
            </div>
            <p className="help-text">
              Make sure Ollama is running locally. Default: http://localhost:11434
            </p>
          </div>
        )}

        {/* Connection Status */}
        <div className="connection-status">
          <div className={`status-indicator ${connectionStatus?.success ? 'success' : 'error'}`}>
            {connectionStatus?.success ? (
              <>
                <FiCheckCircle /> Connected
              </>
            ) : connectionStatus ? (
              <>
                <FiAlertCircle /> {connectionStatus.message}
              </>
            ) : (
              <>
                <FiAlertCircle /> Not tested
              </>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="config-actions">
          <button 
            className="btn btn-outline"
            onClick={handleTestConnection}
            disabled={isLoading}
          >
            <FiRefreshCw className={isLoading ? 'spinning' : ''} />
            Test Connection
          </button>
          
          {getAllModels().find(m => m.id === selectedModelId)?.requiresApiKey && (
            <button 
              className="btn btn-primary"
              onClick={handleApiKeySubmit}
              disabled={isLoading || !apiKeyInput}
            >
              <FiCheck />
              Save Configuration
            </button>
          )}
        </div>
      </div>

      {/* Built-in info */}
      {selectedModelId === 'built_in' && (
        <div className="info-box">
          <FiCpu />
          <div>
            <strong>Built-in Analysis</strong>
            <p>
              Uses local algorithms for budget risk analysis, cash flow predictions, 
              and inventory recommendations. No external API calls required.
            </p>
          </div>
        </div>
      )}

      {/* Ollama info */}
      {selectedModelId === 'local_ollama' && (
        <div className="info-box">
          <FiServer />
          <div>
            <strong>Local LLM with Ollama</strong>
            <p>
              Run AI models locally on your machine. Install Ollama from 
              <a href="https://ollama.ai" target="_blank" rel="noopener noreferrer"> ollama.ai</a> 
              and pull a model like <code>ollama pull llama2</code>
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIModelSelector;
