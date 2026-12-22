import { checkKoboldcppConnection, getAvailableModels, generateChatCompletion } from './koboldcpp';

export type ProviderName = 'koboldcpp';

export interface LLMProvider {
  name: string;
  displayName: string;
  baseUrl: string;
  proxyEndpoint: string;
  checkConnection(): Promise<boolean>;
  getAvailableModels(): Promise<string[]>;
  generateChatCompletion(
    prompt: string,
    systemPrompt?: string,
    model?: string,
    temperature?: number,
    maxTokens?: number
  ): Promise<string>;
}

const PROVIDER: LLMProvider = {
  name: 'koboldcpp',
  displayName: 'Koboldcpp',
  baseUrl: 'http://localhost:5001/v1',
  proxyEndpoint: '/api/koboldcpp/proxy',
  checkConnection: checkKoboldcppConnection,
  getAvailableModels,
  generateChatCompletion,
};

export function getProvider(): LLMProvider {
  return PROVIDER;
}

export function getActiveProvider(): LLMProvider {
  return PROVIDER;
}

export function getActiveProviderName(): ProviderName {
  return 'koboldcpp';
}

export function getAllProviderNames(): ProviderName[] {
  return ['koboldcpp'];
}

export async function getAvailableProviderWithFallback(): Promise<LLMProvider | null> {
  const connected = await PROVIDER.checkConnection();
  return connected ? PROVIDER : null;
}

export async function checkAnyProviderAvailable(): Promise<{ available: boolean; provider: LLMProvider | null }> {
  const provider = await getAvailableProviderWithFallback();
  return { available: provider !== null, provider };
}
