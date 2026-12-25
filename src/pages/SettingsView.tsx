/**
 * Linear-inspired Settings page separating Model Configuration and
 * Custom Instructions into two distinct, clearly structured sections.
 */
import { useEffect, useState } from 'react';
import { Info, RotateCcw, Save } from 'lucide-react';
import {
  INSTRUCTION_PRESETS,
  type AppSettings,
  type ModelDefinition,
  type ParameterLimits,
  type ThinkingLevel,
} from '../types/chat';

interface SettingsViewProps {
  settings: AppSettings;
  models: ModelDefinition[];
  limits: ParameterLimits;
  defaultSystemInstruction: string;
  onSaveSettings: (next: Partial<AppSettings>) => void;
  onResetModelSettings: () => void;
  onResetInstructions: () => void;
}

const THINKING_LABELS: Record<ThinkingLevel, string> = {
  minimal: 'Minimal',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export function SettingsView({
  settings,
  models,
  limits,
  defaultSystemInstruction,
  onSaveSettings,
  onResetModelSettings,
  onResetInstructions,
}: SettingsViewProps) {
  const [instructionDraft, setInstructionDraft] = useState(settings.systemInstruction);
  const [modelDraft, setModelDraft] = useState(settings.model);
  const [temperatureDraft, setTemperatureDraft] = useState(settings.temperature);
  const [maxTokensDraft, setMaxTokensDraft] = useState(settings.maxOutputTokens);
  const [thinkingDraft, setThinkingDraft] = useState<ThinkingLevel>(settings.thinkingLevel);

  const [modelError, setModelError] = useState<string | null>(null);
  const [instructionError, setInstructionError] = useState<string | null>(null);

  useEffect(() => {
    setInstructionDraft(settings.systemInstruction);
  }, [settings.systemInstruction]);

  useEffect(() => {
    setModelDraft(settings.model);
    setTemperatureDraft(settings.temperature);
    setMaxTokensDraft(settings.maxOutputTokens);
    setThinkingDraft(settings.thinkingLevel);
  }, [settings.model, settings.temperature, settings.maxOutputTokens, settings.thinkingLevel]);

  const selectedModel = models.find((m) => m.id === modelDraft) ?? models[0];

  const handleModelChange = (nextModelId: string) => {
    setModelDraft(nextModelId);
    const modelDef = models.find((m) => m.id === nextModelId);
    if (modelDef && !modelDef.supportedThinkingLevels.includes(thinkingDraft)) {
      setThinkingDraft(modelDef.defaultThinkingLevel);
    }
    setModelError(null);
  };

  const handleSaveModelSettings = () => {
    if (
      !Number.isFinite(temperatureDraft) ||
      temperatureDraft < limits.temperature.min ||
      temperatureDraft > limits.temperature.max
    ) {
      setModelError(
        `Temperature must be between ${limits.temperature.min} and ${limits.temperature.max}.`
      );
      return;
    }
    if (
      !Number.isInteger(maxTokensDraft) ||
      maxTokensDraft < limits.maxOutputTokens.min ||
      maxTokensDraft > limits.maxOutputTokens.max
    ) {
      setModelError(
        `Maximum output tokens must be a whole number between ${limits.maxOutputTokens.min} and ${limits.maxOutputTokens.max}.`
      );
      return;
    }
    setModelError(null);
    onSaveSettings({
      model: modelDraft,
      temperature: Number(temperatureDraft.toFixed(2)),
      maxOutputTokens: maxTokensDraft,
      thinkingLevel: thinkingDraft,
    });
  };

  const handleSaveInstructions = () => {
    if (instructionDraft.length > limits.systemInstructionMaxLength) {
      setInstructionError(
        `Instructions must be ${limits.systemInstructionMaxLength.toLocaleString()} characters or fewer.`
      );
      return;
    }
    setInstructionError(null);
    onSaveSettings({
      systemInstruction: instructionDraft.trim() || defaultSystemInstruction,
    });
  };

  const effectivePreview = instructionDraft.trim() || defaultSystemInstruction;

  return (
    <div className="flex-1 overflow-y-auto bg-white px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl">
        {/* Page header */}
        <header className="border-b border-slate-200 pb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Settings
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
            Configure the Gemini model used for generation and tailor default system instructions.
            All preferences are saved locally in this browser.
          </p>
        </header>

        {/* SECTION 1: Model Configuration */}
        <section
          className="grid grid-cols-1 gap-6 border-b border-slate-200 py-8 lg:grid-cols-12 lg:gap-10"
          aria-labelledby="model-config-heading"
        >
          <div className="lg:col-span-4">
            <h2
              id="model-config-heading"
              className="text-[15px] font-semibold text-slate-900"
            >
              Model configuration
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Select a supported Gemini model and adjust reasoning depth, temperature, and maximum
              output length for upcoming API requests.
            </p>
          </div>

          <div className="space-y-6 lg:col-span-8">
            {modelError && (
              <div
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                role="alert"
              >
                {modelError}
              </div>
            )}

            {/* Model selection cards */}
            <div className="space-y-2" role="radiogroup" aria-label="Gemini model">
              {models.map((m) => {
                const selected = m.id === modelDraft;
                return (
                  <label
                    key={m.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all ${
                      selected
                        ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600/20'
                        : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-[#FAFBFD]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="gemini-model"
                      value={m.id}
                      checked={selected}
                      onChange={() => handleModelChange(m.id)}
                      className="mt-0.5 h-4 w-4 accent-blue-600"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-semibold text-slate-900">{m.name}</span>
                        <span className="font-mono text-[11.5px] text-slate-500">{m.id}</span>
                        {m.isDefault && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="text-xs font-medium text-blue-600">Default</span>
                          </>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {m.description}
                      </p>
                      <p className="mt-1 text-[11.5px] text-slate-400">
                        Best for: {m.recommendedFor}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>

            {/* Reasoning depth */}
            <div className="rounded-xl border border-slate-200/90 bg-[#FAFBFD] p-4">
              <div className="flex items-center justify-between gap-4">
                <label className="text-sm font-medium text-slate-900">Reasoning depth</label>
                <span className="font-mono text-xs text-slate-500">
                  {THINKING_LABELS[thinkingDraft]}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Lower levels reduce latency and token usage; higher levels improve multi-step
                analysis.
              </p>
              <div className="mt-3 inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
                {selectedModel.supportedThinkingLevels.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setThinkingDraft(lvl)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      thinkingDraft === lvl
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {THINKING_LABELS[lvl]}
                  </button>
                ))}
              </div>
            </div>

            {/* Temperature & Max Output Tokens */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200/90 bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="temperature-slider"
                    className="text-sm font-medium text-slate-900"
                  >
                    Temperature
                  </label>
                  <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {temperatureDraft.toFixed(1)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Focused (0.0) to creative (2.0).
                </p>
                <div className="mt-4 flex items-center gap-2.5">
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {limits.temperature.min.toFixed(1)}
                  </span>
                  <input
                    id="temperature-slider"
                    type="range"
                    min={limits.temperature.min}
                    max={limits.temperature.max}
                    step={0.1}
                    value={temperatureDraft}
                    onChange={(e) => {
                      setTemperatureDraft(parseFloat(e.target.value));
                      if (modelError) setModelError(null);
                    }}
                    className="cf-slider flex-1"
                  />
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {limits.temperature.max.toFixed(1)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/90 bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="max-tokens-slider"
                    className="text-sm font-medium text-slate-900"
                  >
                    Max output tokens
                  </label>
                  <input
                    type="number"
                    min={limits.maxOutputTokens.min}
                    max={limits.maxOutputTokens.max}
                    step={128}
                    value={maxTokensDraft}
                    aria-label="Maximum output tokens value"
                    onChange={(e) => {
                      const parsed = parseInt(e.target.value, 10);
                      if (!Number.isNaN(parsed)) {
                        setMaxTokensDraft(parsed);
                      }
                      if (modelError) setModelError(null);
                    }}
                    className="w-20 rounded-md border border-slate-200 bg-[#F7F8FA] px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Caps response and reasoning tokens.
                </p>
                <div className="mt-4 flex items-center gap-2.5">
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {limits.maxOutputTokens.min}
                  </span>
                  <input
                    id="max-tokens-slider"
                    type="range"
                    min={limits.maxOutputTokens.min}
                    max={limits.maxOutputTokens.max}
                    step={256}
                    value={Math.min(
                      limits.maxOutputTokens.max,
                      Math.max(limits.maxOutputTokens.min, maxTokensDraft)
                    )}
                    onChange={(e) => {
                      setMaxTokensDraft(parseInt(e.target.value, 10));
                      if (modelError) setModelError(null);
                    }}
                    className="cf-slider flex-1"
                  />
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {limits.maxOutputTokens.max}
                  </span>
                </div>
              </div>
            </div>

            {!selectedModel.supportsTemperature && (
              <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-[#F7F8FA] px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                <span>
                  {selectedModel.name} uses adaptive decoding on the Gemini API. Your temperature
                  preference is saved locally and applied directly when using Gemini 3.5 Flash
                  Lite.
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleSaveModelSettings}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-slate-800 whitespace-nowrap"
              >
                <Save className="h-4 w-4" />
                <span>Save model settings</span>
              </button>
              <button
                type="button"
                onClick={onResetModelSettings}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset defaults</span>
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 2: Custom AI Instructions */}
        <section
          className="grid grid-cols-1 gap-6 border-b border-slate-200 py-8 lg:grid-cols-12 lg:gap-10"
          aria-labelledby="custom-instructions-heading"
        >
          <div className="lg:col-span-4">
            <h2
              id="custom-instructions-heading"
              className="text-[15px] font-semibold text-slate-900"
            >
              Custom instructions
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Sent as the system instruction on every Gemini request to shape tone, formatting, and
              explanation depth across conversations.
            </p>
          </div>

          <div className="space-y-5 lg:col-span-8">
            {instructionError && (
              <div
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                role="alert"
              >
                {instructionError}
              </div>
            )}

            <div>
              <div className="flex items-baseline justify-between gap-4">
                <label
                  htmlFor="custom-instructions-input"
                  className="text-sm font-medium text-slate-900"
                >
                  System prompt
                </label>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {instructionDraft.length.toLocaleString()} /{' '}
                  {limits.systemInstructionMaxLength.toLocaleString()}
                </span>
              </div>
              <textarea
                id="custom-instructions-input"
                rows={5}
                value={instructionDraft}
                maxLength={limits.systemInstructionMaxLength}
                onChange={(e) => {
                  setInstructionDraft(e.target.value);
                  if (instructionError) setInstructionError(null);
                }}
                placeholder="Describe how you want ChatFlow AI to respond…"
                className="mt-2 w-full rounded-xl border border-slate-200/95 bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div>
              <div className="text-xs font-medium text-slate-500">Quick presets</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {INSTRUCTION_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setInstructionDraft(preset.text)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 whitespace-nowrap"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-[#F7F8FA] p-4">
              <div className="text-xs font-semibold text-slate-700">Live preview</div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 whitespace-pre-wrap">
                {effectivePreview}
              </p>
              <div className="mt-3 border-t border-slate-200/80 pt-2.5 text-[11.5px] leading-relaxed text-slate-400">
                Default: {defaultSystemInstruction}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleSaveInstructions}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-slate-800 whitespace-nowrap"
              >
                <Save className="h-4 w-4" />
                <span>Save instructions</span>
              </button>
              <button
                type="button"
                onClick={onResetInstructions}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset to default</span>
              </button>
            </div>
          </div>
        </section>

        {/* Browser storage note */}
        <section className="py-7">
          <p className="text-xs leading-relaxed text-slate-500">
            <span className="font-semibold text-slate-700">Local storage notice:</span>{' '}
            ChatFlow AI stores conversations, preferences, instructions, and token usage strictly
            in this browser&apos;s LocalStorage. Data does not synchronize across different browsers
            or devices. The Gemini API key is configured securely on the server side.
          </p>
        </section>
      </div>
    </div>
  );
}
