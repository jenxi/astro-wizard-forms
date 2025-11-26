import type { FormConfig, FormField, FormData } from './form-types';
import { validateField } from './form-validation';

export interface WizardFormOptions {
	config: FormConfig;
	onSubmit: (data: FormData, captchaToken?: string | null) => Promise<{ success: boolean; error?: string }>;
	enableCaptcha?: boolean;
	captchaProvider?: 'turnstile' | 'recaptcha';
	captchaSiteKey?: string;
	countryFlags?: Record<string, string>;
}

export async function initWizardForm(options: WizardFormOptions) {
	const {
		config,
		onSubmit,
		enableCaptcha = false,
		captchaProvider = 'turnstile',
		captchaSiteKey,
		countryFlags = {}
	} = options;

	let selectedProfile: string | null = null;
	let formData: FormData = {};
	let errors: Record<string, string> = {};
	let isSubmitting = false;
	let currentStep = 0;
	let captchaWidgetId: number | null = null;
	let captchaToken: string | null = null;

	const branchForm = document.getElementById('branch-form');
	const formContainer = document.getElementById('form-container');
	const confirmation = document.getElementById('confirmation');
	const profileError = document.getElementById('profile-error');
	const profileSelection = document.getElementById('profile-selection');

	if (!branchForm || !formContainer || !confirmation || !profileSelection) return;

	// Profile selection handlers
	document.querySelectorAll('input[name="profileType"]').forEach((radio) => {
		radio.addEventListener('change', (e) => {
			const target = e.target as HTMLInputElement;
			selectedProfile = target.value;
			formData = { profileType: selectedProfile };
			errors = {};
			currentStep = 0;

			// Update visual selection
			document.querySelectorAll('.profile-option').forEach((el) => {
				el.classList.remove('selected');
			});
			const option = target.closest('.profile-option');
			if (option) {
				option.classList.add('selected');
			}

			// Hide profile selection, show branch form
			if (profileError) profileError.classList.add('hidden');
			profileSelection.classList.add('hidden');
			branchForm.classList.remove('hidden');
			branchForm.classList.add('flex', 'flex-col');

			setTimeout(() => {
				branchForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
			}, 100);

			renderStep();
		});
	});

	// Keyboard shortcuts for profile selection (A, B, C)
	const profileSelectionHandler = (e: KeyboardEvent) => {
		if (!profileSelection || profileSelection.classList.contains('hidden')) return;

		const target = e.target as HTMLElement;
		if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

		if (e.key.length === 1 && /^[a-zA-Z]$/.test(e.key)) {
			const keyIndex = e.key.toUpperCase().charCodeAt(0) - 65;
			const options = config.profileSelection.options;

			if (keyIndex < options.length) {
				e.preventDefault();
				const profile = options[keyIndex];
				const radio = document.querySelector(`input[name="profileType"][value="${profile.value}"]`) as HTMLInputElement;
				if (radio) {
					radio.checked = true;
					radio.dispatchEvent(new Event('change', { bubbles: true }));
				}
			}
		}
	};

	document.addEventListener('keydown', profileSelectionHandler);

	// Helper functions
	function getCurrentSteps(): FormField[] {
		if (!selectedProfile || !config.branches[selectedProfile]) return [];
		return config.branches[selectedProfile];
	}

	function getCurrentStep(): FormField | null {
		const steps = getCurrentSteps();
		return steps[currentStep] || null;
	}

	function updateField(field: string, value: any) {
		formData[field] = value;

		// Validate the field
		const currentStepData = getCurrentStep();
		if (currentStepData && currentStepData.field === field) {
			const validation = validateField(currentStepData, formData);
			if (!validation.valid && validation.message) {
				errors[field] = validation.message;
			} else {
				delete errors[field];
			}
		}
	}

	function nextStep() {
		const step = getCurrentStep();
		const steps = getCurrentSteps();
		if (!step) return;

		// Validate current step
		const validation = validateField(step, formData);
		if (!validation.valid && validation.message) {
			errors[step.field] = validation.message;
			renderStep();
			return;
		}

		// Clear error and move to next step
		delete errors[step.field];
		if (currentStep < steps.length - 1) {
			currentStep++;
			renderStep();
		}
	}

	function previousStep() {
		if (currentStep > 0) {
			currentStep--;
			renderStep();
		}
	}

	async function handleSubmit() {
		const step = getCurrentStep();
		if (!step) return;

		// Validate current step
		const validation = validateField(step, formData);
		if (!validation.valid && validation.message) {
			errors[step.field] = validation.message;
			renderStep();
			return;
		}

		// Check for CAPTCHA token if enabled
		if (enableCaptcha && !captchaToken) {
			errors['captcha'] = 'Please complete the CAPTCHA verification';
			renderStep();
			return;
		}

		isSubmitting = true;
		renderStep();

		try {
			const result = await onSubmit(formData, enableCaptcha ? captchaToken : null);

			if (result.success) {
				// Show confirmation
				branchForm.classList.add('hidden');
				confirmation.classList.remove('hidden');
				confirmation.innerHTML = `
					<div class="text-center space-y-6 p-8">
						<div class="text-6xl">✓</div>
						<h2 class="text-3xl font-semibold text-white">Thank you!</h2>
						<p class="text-lg text-gray-300">We'll be in touch shortly.</p>
					</div>
				`;
			} else {
				errors['submit'] = result.error || 'Failed to submit form. Please try again.';
				isSubmitting = false;
				renderStep();
			}
		} catch (error) {
			errors['submit'] = 'An error occurred. Please try again.';
			isSubmitting = false;
			renderStep();
		}
	}

	function renderStep() {
		if (!selectedProfile) return;

		const step = getCurrentStep();
		const steps = getCurrentSteps();
		if (!step) return;

		const errorToShow = errors[step.field] || errors['submit'] || errors['captcha'] || undefined;
		const isLastStep = currentStep === steps.length - 1;
		const totalSteps = steps.length;

		branchForm.innerHTML = `
			<!-- Progress indicator -->
			<div class="mb-6 md:mb-8 flex-shrink-0">
				<div class="flex justify-between items-center mb-2">
					<span class="text-sm text-gray-300">Step ${currentStep + 1} of ${totalSteps}</span>
				</div>
				<div class="w-full bg-gray-700 rounded-full h-2">
					<div class="bg-gradient-to-r from-brand-blue-light to-brand-purple-gradient h-2 rounded-full transition-all duration-300" style="width: ${((currentStep + 1) / totalSteps) * 100}%"></div>
				</div>
			</div>

			<!-- Question Title -->
			<h2 class="text-2xl md:text-3xl font-semibold text-white mb-2 text-left">
				${step.label}
			</h2>
			${step.type === 'multi-select' ? '<p class="text-sm text-gray-300 mb-6 md:mb-8 text-left">Select all applicable</p>' : '<div class="mb-4"></div>'}

			<!-- Current step field -->
			<div class="flex-1 flex flex-col justify-center min-h-0 py-4 md:py-8">
				${renderField(step, formData[step.field], errorToShow)}
			</div>

			<!-- CAPTCHA widget (only on last step if enabled) -->
			${isLastStep && enableCaptcha ? `
				<div class="flex justify-center my-4" id="captcha-container"></div>
			` : ''}

			<!-- Navigation buttons -->
			<div class="mt-6 md:mt-8 flex gap-4 flex-shrink-0 w-full">
				${currentStep > 0 ? `
					<div class="wizard-nav-wrapper flex-1">
						<button type="button" data-prev class="wizard-nav-button inline-flex items-center justify-center gap-2 px-6 py-3 md:px-8 md:py-4 text-base md:text-lg font-semibold rounded-lg text-white w-full">
							<span>Back</span>
							<span class="hidden md:inline text-xs opacity-70"><kbd class="px-1.5 py-0.5 bg-black border border-white/30 rounded text-white">Esc</kbd></span>
						</button>
					</div>
				` : '<div class="flex-1"></div>'}
				${!isLastStep ? `
					${isFieldFilled(step) ? `
						<div class="wizard-nav-wrapper flex-1">
							<button type="button" data-next class="wizard-nav-button inline-flex items-center justify-center gap-2 px-6 py-3 md:px-8 md:py-4 text-base md:text-lg font-semibold rounded-lg text-white w-full">
								<span>Next</span>
								<span class="hidden md:inline text-xs opacity-70"><kbd class="px-1.5 py-0.5 bg-black border border-white/30 rounded text-white">↵</kbd></span>
							</button>
						</div>
					` : '<div class="flex-1"></div>'}
				` : `
					<div class="wizard-nav-wrapper flex-1 ${isSubmitting ? 'opacity-60 cursor-not-allowed' : ''}">
						<button type="button" data-submit class="wizard-nav-button inline-flex items-center justify-center gap-2 px-6 py-3 md:px-8 md:py-4 text-base md:text-lg font-semibold rounded-lg text-white w-full" ${isSubmitting ? 'disabled' : ''}>
							${isSubmitting ? 'Submitting...' : config.metadata.submitButtonText}
						</button>
					</div>
				`}
			</div>
		`;

		// Attach event listeners
		const nextBtn = branchForm.querySelector('[data-next]');
		if (nextBtn) nextBtn.addEventListener('click', nextStep);

		const prevBtn = branchForm.querySelector('[data-prev]');
		if (prevBtn) prevBtn.addEventListener('click', previousStep);

		const submitBtn = branchForm.querySelector('[data-submit]');
		if (submitBtn) submitBtn.addEventListener('click', handleSubmit);

		// Setup keyboard shortcuts
		setupKeyboardShortcuts(step);

		// Initialize CAPTCHA on last step if enabled
		if (isLastStep && enableCaptcha) {
			initializeCaptcha();
		}

		// Auto-focus
		autoFocusField(step);
	}

	function renderField(step: FormField, value: any, error: string | undefined): string {
		switch (step.type) {
			case 'single-select':
				return renderSingleSelect(step, value, error);

			case 'multi-select':
				return renderMultiSelect(step, value, error);

			case 'yes-no':
				return renderYesNo(step, value, error);

			case 'text':
				return renderTextInput(step, value, error, 'text');

			case 'multi-line-text':
				return renderTextArea(step, value, error);

			case 'name':
				return renderNameField(step, value, error);

			case 'email':
				return renderTextInput(step, value, error, 'email');

			case 'phone':
				return renderTextInput(step, value, error, 'tel');

			case 'url':
				return renderTextInput(step, value, error, 'url');

			case 'number':
				return renderNumberInput(step, value, error);

			default:
				return '';
		}
	}

	function renderSingleSelect(step: FormField, value: any, error: string | undefined): string {
		if (!step.options) return '';

		const otherFieldName = `${step.field}Other`;
		const showOtherInput = value === 'Other' || value === 'Other ASEAN';

		// Check if this is a country field and has flag mapping
		const isCountryField = step.field === 'country';

		return `
			<div class="w-full h-full flex flex-col justify-center">
				<div class="${step.options.length % 2 === 0 ? 'space-y-3 md:grid md:grid-cols-2 lg:grid-cols-2 md:gap-4 md:space-y-0' : 'space-y-3'}">
					${step.options.map((opt: string, index: number) => {
						const flag = (isCountryField && countryFlags[opt]) ? countryFlags[opt] + ' ' : '';
						const keyLabel = String.fromCharCode(65 + index);
						const isSelected = value === opt;
						return `
						<div class="form-option-wrapper ${isSelected ? 'selected' : ''}">
							<label class="form-option-dark flex items-center gap-4 h-[80px] p-5 border rounded-lg cursor-pointer text-base md:text-lg ${isSelected ? 'bg-[#312E81] text-white border-white/20' : 'bg-[#1E1B4B] text-white border-white/20'} hover:bg-white hover:text-[#1E1B4B] transition-colors">
								<span class="hidden md:inline text-xs opacity-80"><kbd class="px-2 py-1 bg-black border border-white/30 rounded text-white">${keyLabel}</kbd></span>
								<span class="flex-1">${flag}${opt}</span>
								<input
									type="radio"
									name="${step.field}"
									data-field="${step.field}"
									value="${opt}"
									${isSelected ? 'checked' : ''}
									class="sr-only"
								/>
							</label>
						</div>
					`;
					}).join('')}
				</div>
				${showOtherInput ? `
					<div class="mt-4">
						<input
							type="text"
							name="${otherFieldName}"
							data-field="${otherFieldName}"
							value="${formData[otherFieldName] || ''}"
							placeholder="Please specify"
							class="form-input-dark w-full px-4 py-4 text-lg border ${errors[otherFieldName] ? 'border-red-400' : 'border-white/20'} rounded-lg"
							style="background-color: #1E1B4B; color: white;"
						/>
						${errors[otherFieldName] ? `<p class="mt-2 text-sm text-red-400 text-left">${errors[otherFieldName]}</p>` : ''}
					</div>
				` : ''}
				${error ? `<p class="mt-2 text-sm text-red-400 text-left">${error}</p>` : ''}
			</div>
		`;
	}

	function renderMultiSelect(step: FormField, value: any, error: string | undefined): string {
		if (!step.options) return '';

		const selectedValues = Array.isArray(value) ? value : [];
		const otherFieldName = `${step.field}Other`;
		const showOtherInput = selectedValues.includes('Other');

		return `
			<div class="w-full h-full flex flex-col justify-center">
				<div class="${step.options.length % 2 === 0 ? 'space-y-3 md:grid md:grid-cols-2 lg:grid-cols-2 md:gap-4 md:space-y-0' : 'space-y-3'}">
					${step.options.map((opt: string, index: number) => {
						const keyLabel = String.fromCharCode(65 + index);
						const isSelected = selectedValues.includes(opt);
						return `
						<div class="form-option-wrapper ${isSelected ? 'selected' : ''}">
							<label class="form-option-dark flex items-center gap-4 h-[80px] p-5 border rounded-lg cursor-pointer text-base md:text-lg ${isSelected ? 'bg-[#312E81] text-white border-white/20' : 'bg-[#1E1B4B] text-white border-white/20'} hover:bg-white hover:text-[#1E1B4B] transition-colors">
								<span class="hidden md:inline text-xs opacity-80"><kbd class="px-2 py-1 bg-black border border-white/30 rounded text-white">${keyLabel}</kbd></span>
								<span class="flex-1">${opt}</span>
								<input
									type="checkbox"
									name="${step.field}"
									data-field="${step.field}"
									value="${opt}"
									${isSelected ? 'checked' : ''}
									class="sr-only"
								/>
							</label>
						</div>
					`;
					}).join('')}
				</div>
				${showOtherInput ? `
					<div class="mt-4">
						<input
							type="text"
							name="${otherFieldName}"
							data-field="${otherFieldName}"
							value="${formData[otherFieldName] || ''}"
							placeholder="Please specify"
							class="form-input-dark w-full px-4 py-4 text-lg border ${errors[otherFieldName] ? 'border-red-400' : 'border-white/20'} rounded-lg"
							style="background-color: #1E1B4B; color: white;"
						/>
						${errors[otherFieldName] ? `<p class="mt-2 text-sm text-red-400 text-left">${errors[otherFieldName]}</p>` : ''}
					</div>
				` : ''}
				${error ? `<p class="mt-2 text-sm text-red-400 text-left">${error}</p>` : ''}
			</div>
		`;
	}

	function renderYesNo(step: FormField, value: any, error: string | undefined): string {
		const isYes = value === true || value === 'yes';
		const isNo = value === false || value === 'no';

		return `
			<div class="w-full h-full flex flex-col justify-center">
				<div class="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
					<div class="form-option-wrapper ${isYes ? 'selected' : ''}">
						<label class="form-option-dark flex items-center gap-4 h-[80px] p-5 border rounded-lg cursor-pointer text-base md:text-lg ${isYes ? 'bg-[#312E81] text-white border-white/20' : 'bg-[#1E1B4B] text-white border-white/20'} hover:bg-white hover:text-[#1E1B4B] transition-colors">
							<span class="hidden md:inline text-xs opacity-80"><kbd class="px-2 py-1 bg-black border border-white/30 rounded text-white">Y</kbd></span>
							<span class="flex-1">Yes</span>
							<input
								type="radio"
								name="${step.field}"
								data-field="${step.field}"
								value="yes"
								${isYes ? 'checked' : ''}
								class="sr-only"
							/>
						</label>
					</div>
					<div class="form-option-wrapper ${isNo ? 'selected' : ''}">
						<label class="form-option-dark flex items-center gap-4 h-[80px] p-5 border rounded-lg cursor-pointer text-base md:text-lg ${isNo ? 'bg-[#312E81] text-white border-white/20' : 'bg-[#1E1B4B] text-white border-white/20'} hover:bg-white hover:text-[#1E1B4B] transition-colors">
							<span class="hidden md:inline text-xs opacity-80"><kbd class="px-2 py-1 bg-black border border-white/30 rounded text-white">N</kbd></span>
							<span class="flex-1">No</span>
							<input
								type="radio"
								name="${step.field}"
								data-field="${step.field}"
								value="no"
								${isNo ? 'checked' : ''}
								class="sr-only"
							/>
						</label>
					</div>
				</div>
				${error ? `<p class="mt-2 text-sm text-red-400 text-left">${error}</p>` : ''}
			</div>
		`;
	}

	function renderTextInput(step: FormField, value: any, error: string | undefined, inputType: string): string {
		return `
			<div class="w-full h-full flex flex-col justify-center">
				<input
					type="${inputType}"
					name="${step.field}"
					data-field="${step.field}"
					value="${value || ''}"
					placeholder="${step.placeholder || ''}"
					class="form-input-dark w-full px-4 py-5 md:py-6 text-lg md:text-xl border ${error ? 'border-red-400' : 'border-white/20'} rounded-lg"
					style="background-color: #1E1B4B; color: white;"
					novalidate
				/>
				${error ? `<p class="mt-2 text-sm text-red-400 text-left">${error}</p>` : ''}
			</div>
		`;
	}

	function renderTextArea(step: FormField, value: any, error: string | undefined): string {
		return `
			<div class="w-full h-full flex flex-col justify-center">
				<textarea
					name="${step.field}"
					data-field="${step.field}"
					placeholder="${step.placeholder || ''}"
					rows="6"
					class="form-input-dark w-full px-4 py-4 text-lg border ${error ? 'border-red-400' : 'border-white/20'} rounded-lg resize-none"
					style="background-color: #1E1B4B; color: white;"
				>${value || ''}</textarea>
				${error ? `<p class="mt-2 text-sm text-red-400 text-left">${error}</p>` : ''}
			</div>
		`;
	}

	function renderNameField(step: FormField, value: any, error: string | undefined): string {
		const firstName = formData[`${step.field}First`] || '';
		const lastName = formData[`${step.field}Last`] || '';

		return `
			<div class="w-full h-full flex flex-col justify-center">
				<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
					<div>
						<input
							type="text"
							name="${step.field}First"
							data-field="${step.field}First"
							value="${firstName}"
							placeholder="First Name"
							class="form-input-dark w-full px-4 py-5 md:py-6 text-lg md:text-xl border ${error ? 'border-red-400' : 'border-white/20'} rounded-lg"
							style="background-color: #1E1B4B; color: white;"
						/>
					</div>
					<div>
						<input
							type="text"
							name="${step.field}Last"
							data-field="${step.field}Last"
							value="${lastName}"
							placeholder="Last Name"
							class="form-input-dark w-full px-4 py-5 md:py-6 text-lg md:text-xl border ${error ? 'border-red-400' : 'border-white/20'} rounded-lg"
							style="background-color: #1E1B4B; color: white;"
						/>
					</div>
				</div>
				${error ? `<p class="mt-2 text-sm text-red-400 text-left">${error}</p>` : ''}
			</div>
		`;
	}

	function renderNumberInput(step: FormField, value: any, error: string | undefined): string {
		return `
			<div class="w-full h-full flex flex-col justify-center">
				<input
					type="number"
					name="${step.field}"
					data-field="${step.field}"
					value="${value || ''}"
					placeholder="${step.placeholder || ''}"
					${step.min !== undefined ? `min="${step.min}"` : ''}
					${step.max !== undefined ? `max="${step.max}"` : ''}
					class="form-input-dark w-full px-4 py-5 md:py-6 text-lg md:text-xl border ${error ? 'border-red-400' : 'border-white/20'} rounded-lg"
					style="background-color: #1E1B4B; color: white;"
				/>
				${error ? `<p class="mt-2 text-sm text-red-400 text-left">${error}</p>` : ''}
			</div>
		`;
	}

	// Helper function to check if current field is filled
	function isFieldFilled(step: FormField): boolean {
		// For name fields, check both first and last name
		if (step.type === 'name') {
			const firstName = formData[`${step.field}First`];
			const lastName = formData[`${step.field}Last`];
			return !!(firstName && firstName.trim() && lastName && lastName.trim());
		}

		// For multi-select, check if array has items
		if (step.type === 'multi-select') {
			return Array.isArray(formData[step.field]) && formData[step.field].length > 0;
		}

		// For other fields, check if value exists and is not empty
		const value = formData[step.field];
		return value !== undefined && value !== null && value !== '';
	}

	function setupKeyboardShortcuts(step: FormField) {
		const handleKeyDown = (e: KeyboardEvent) => {
			const target = e.target as HTMLElement;
			const isTextInput = target.tagName === 'INPUT' &&
				((target as HTMLInputElement).type === 'text' ||
				 (target as HTMLInputElement).type === 'email' ||
				 (target as HTMLInputElement).type === 'tel' ||
				 (target as HTMLInputElement).type === 'url' ||
				 (target as HTMLInputElement).type === 'number');
			const isTextArea = target.tagName === 'TEXTAREA';
			const isInTextField = isTextInput || isTextArea;

			// If in text field, only handle specific navigation keys
			if (isInTextField) {
				// Allow Tab for navigation
				if (e.key === 'Tab') {
					return; // Let browser handle Tab navigation
				}

				// Allow Ctrl/Cmd+Enter to submit/advance
				if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
					e.preventDefault();
					const isLastStep = currentStep === getCurrentSteps().length - 1;
					if (isFieldFilled(step) && !isLastStep) {
						nextStep();
					} else if (isLastStep && isFieldFilled(step)) {
						handleSubmit();
					}
					return;
				}

				// Block arrow keys, Escape, and Enter from triggering form navigation
				if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' ||
					e.key === 'ArrowUp' || e.key === 'ArrowDown' ||
					e.key === 'Escape' || e.key === 'Enter') {
					return; // Let browser handle these normally (cursor movement, etc.)
				}

				// Allow all other keys (letters, numbers, etc.) for normal typing
				return;
			}

			// Letter shortcuts for single-select, multi-select (only when not in text field)
			if ((step.type === 'single-select' || step.type === 'multi-select') && step.options &&
				e.key.length === 1 && /^[a-zA-Z]$/.test(e.key)) {
				const keyIndex = e.key.toUpperCase().charCodeAt(0) - 65;
				if (keyIndex < step.options.length) {
					e.preventDefault();
					const opt = step.options[keyIndex];
					const input = branchForm.querySelector(`input[name="${step.field}"][value="${opt}"]`) as HTMLInputElement;
					if (input) {
						if (step.type === 'single-select') {
							input.checked = true;
						} else {
							input.checked = !input.checked;
						}
						input.dispatchEvent(new Event('change', { bubbles: true }));
					}
				}
				return;
			}

			// Y/N shortcuts for yes-no fields (only when not in text field)
			if (step.type === 'yes-no') {
				if (e.key.toLowerCase() === 'y') {
					e.preventDefault();
					const yesInput = branchForm.querySelector(`input[name="${step.field}"][value="yes"]`) as HTMLInputElement;
					if (yesInput) {
						yesInput.checked = true;
						yesInput.dispatchEvent(new Event('change', { bubbles: true }));
					}
					return;
				}
				if (e.key.toLowerCase() === 'n') {
					e.preventDefault();
					const noInput = branchForm.querySelector(`input[name="${step.field}"][value="no"]`) as HTMLInputElement;
					if (noInput) {
						noInput.checked = true;
						noInput.dispatchEvent(new Event('change', { bubbles: true }));
					}
					return;
				}
			}

			// Enter key to advance
			if (e.key === 'Enter') {
				e.preventDefault();
				const isLastStep = currentStep === getCurrentSteps().length - 1;

				if (isFieldFilled(step) && !isLastStep) {
					nextStep();
				} else if (isLastStep && isFieldFilled(step)) {
					handleSubmit();
				}
				return;
			}

			// Escape or Arrow Left for previous
			if ((e.key === 'Escape' || e.key === 'ArrowLeft') && currentStep > 0) {
				e.preventDefault();
				previousStep();
				return;
			}

			// Arrow Right for next
			if (e.key === 'ArrowRight') {
				const isLastStep = currentStep === getCurrentSteps().length - 1;
				if (isFieldFilled(step) && !isLastStep) {
					e.preventDefault();
					nextStep();
					return;
				}
			}
		};

		// Remove existing handler
		const existingHandler = (branchForm as any)._keyboardHandler;
		if (existingHandler) {
			document.removeEventListener('keydown', existingHandler);
		}

		// Add new handler
		document.addEventListener('keydown', handleKeyDown);
		(branchForm as any)._keyboardHandler = handleKeyDown;
	}

	function initializeCaptcha() {
		if (!enableCaptcha || !captchaSiteKey) return;

		const initCaptcha = () => {
			const captchaContainer = branchForm.querySelector('#captcha-container');
			if (!captchaContainer) return;

			if (captchaProvider === 'turnstile') {
				if (typeof (window as any).turnstile === 'undefined') {
					setTimeout(initCaptcha, 100);
					return;
				}

				if (captchaWidgetId !== null) {
					try {
						(window as any).turnstile.remove(captchaWidgetId);
					} catch (e) {}
				}

				captchaContainer.innerHTML = '';

				try {
					captchaWidgetId = (window as any).turnstile.render(captchaContainer, {
						sitekey: captchaSiteKey,
						theme: 'dark',
						callback: (token: string) => {
							captchaToken = token;
						},
						'error-callback': () => {
							captchaToken = null;
						},
						'expired-callback': () => {
							captchaToken = null;
						},
					});
				} catch (error) {
					console.error('Captcha render error:', error);
					captchaWidgetId = null;
				}
			}
			// Add support for other CAPTCHA providers here (reCAPTCHA, hCaptcha, etc.)
		};

		setTimeout(initCaptcha, 200);
	}

	function autoFocusField(step: FormField) {
		setTimeout(() => {
			const firstInput = branchForm.querySelector('input:not([type="radio"]):not([type="checkbox"]):not([type="hidden"]), select, textarea') as HTMLElement;
			if (firstInput && typeof firstInput.focus === 'function') {
				firstInput.focus();
			} else {
				const checkedOption = branchForm.querySelector('input[type="radio"]:checked, input[type="checkbox"]:checked') as HTMLElement;
				const firstOption = branchForm.querySelector('input[type="radio"], input[type="checkbox"]') as HTMLElement;
				if (checkedOption) {
					checkedOption.focus();
				} else if (firstOption) {
					firstOption.focus();
				}
			}
		}, 150);
	}

	// Event delegation for form field updates
	branchForm.addEventListener('change', (e) => {
		const target = e.target as HTMLElement;
		if (target.tagName === 'SELECT' || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
			const field = target.getAttribute('data-field') || target.getAttribute('name');
			if (field && field !== 'profileType') {
				let value: any;
				if (target.tagName === 'INPUT') {
					const input = target as HTMLInputElement;
					if (input.type === 'checkbox') {
						const checkboxes = branchForm.querySelectorAll(`input[name="${field}"]:checked`);
						value = Array.from(checkboxes).map((cb) => (cb as HTMLInputElement).value);
					} else if (input.type === 'radio') {
						value = input.value;
						// Convert yes/no to boolean
						if (value === 'yes') value = true;
						if (value === 'no') value = false;
					} else {
						value = input.value;
					}
				} else if (target.tagName === 'TEXTAREA') {
					value = (target as HTMLTextAreaElement).value;
				} else {
					value = (target as HTMLSelectElement).value;
				}
				updateField(field, value);

				// Re-render for radio/checkbox to update visual state and show/hide Next button
				if (target.tagName === 'INPUT' && ((target as HTMLInputElement).type === 'radio' || (target as HTMLInputElement).type === 'checkbox')) {
					renderStep();
					return;
				}

				// Re-render for select to show/hide Next button
				if (target.tagName === 'SELECT') {
					renderStep();
					return;
				}
			}
		}
	});

	// Handle input events for text fields to show/hide Next button as user types
	branchForm.addEventListener('input', (e) => {
		const target = e.target as HTMLElement;
		if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
			const input = target as HTMLInputElement | HTMLTextAreaElement;
			const field = target.getAttribute('data-field') || target.getAttribute('name');
			if (field && field !== 'profileType') {
				// Only handle text inputs (not radio/checkbox which use 'change' event)
				const isTextInput = !input.type || input.type === 'text' || input.type === 'email' ||
					input.type === 'tel' || input.type === 'url' || input.type === 'number';
				if (isTextInput || target.tagName === 'TEXTAREA') {
					const value = input.value;
					updateField(field, value);
					// Re-render to show/hide Next button based on whether field is filled
					renderStep();
				}
			}
		}
	});
}
