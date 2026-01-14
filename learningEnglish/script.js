class EnglishLearningApp {
    constructor() {
        this.spanishText = document.getElementById('spanish-text');
        this.englishText = document.getElementById('english-text');
        this.translateBtn = document.getElementById('translate-btn');
        this.clearBtn = document.getElementById('clear-btn');
        this.resultSection = document.getElementById('result-section');
        this.correctTranslation = document.getElementById('correct-translation');
        this.scoreDisplay = document.getElementById('score-display');
        this.corrections = document.getElementById('corrections');
        
        this.initEventListeners();
    }

    initEventListeners() {
        this.translateBtn.addEventListener('click', () => this.verifyTranslation());
        this.clearBtn.addEventListener('click', () => this.clearAll());
        
        // Enter key support
        this.englishText.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && e.ctrlKey) {
                this.verifyTranslation();
            }
        });
    }

    async verifyTranslation() {
        const spanishText = this.spanishText.value.trim();
        const userTranslation = this.englishText.value.trim();

        if (!spanishText || !userTranslation) {
            this.showMessage('Por favor completa ambos campos', 'error');
            return;
        }

        this.translateBtn.disabled = true;
        this.translateBtn.textContent = 'Verificando...';

        try {
            // Usar MyMemory API (gratuita y sin API key)
            const correctTranslation = await this.translateText(spanishText);
            
            // Calcular puntuación y generar correcciones
            const analysis = this.analyzeTranslation(userTranslation, correctTranslation);
            
            // Mostrar resultados
            this.displayResults(correctTranslation, analysis);
            
        } catch (error) {
            console.error('Error en traducción:', error);
            this.showMessage('Error al verificar la traducción. Intenta de nuevo.', 'error');
        } finally {
            this.translateBtn.disabled = false;
            this.translateBtn.textContent = 'Verificar Traducción';
        }
    }

    async translateText(text) {
        // MyMemory API - gratuita y sin requerir API key
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=es|en`;
        
        try {
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.responseStatus === 200 && data.responseData.translatedText) {
                return data.responseData.translatedText;
            } else {
                throw new Error('Error en API de traducción');
            }
        } catch (error) {
            // Fallback a traducción básica si la API falla
            return this.basicTranslation(text);
        }
    }

    basicTranslation(text) {
        // Traducciones básicas comunes como fallback
        const commonTranslations = {
            'hola': 'hello',
            'adiós': 'goodbye',
            'por favor': 'please',
            'gracias': 'thank you',
            'buenos días': 'good morning',
            'buenas tardes': 'good afternoon',
            'buenas noches': 'good night',
            '¿cómo estás?': 'how are you?',
            'me llamo': 'my name is',
            'soy de': 'i am from'
        };

        const lowerText = text.toLowerCase();
        for (const [spanish, english] of Object.entries(commonTranslations)) {
            if (lowerText.includes(spanish)) {
                return english;
            }
        }

        return `[Traducción no disponible - "${text}"]`;
    }

    analyzeTranslation(userTranslation, correctTranslation) {
        const userWords = userTranslation.toLowerCase().split(/\s+/).filter(w => w.length > 0);
        const correctWords = correctTranslation.toLowerCase().split(/\s+/).filter(w => w.length > 0);
        
        // Calcular similitud básica
        let matches = 0;
        const maxLength = Math.max(userWords.length, correctWords.length);
        
        for (let i = 0; i < Math.min(userWords.length, correctWords.length); i++) {
            if (userWords[i] === correctWords[i]) {
                matches++;
            }
        }
        
        // Similitud de palabras (sin orden)
        const userSet = new Set(userWords);
        const correctSet = new Set(correctWords);
        const wordMatches = [...userSet].filter(word => correctSet.has(word)).length;
        
        const positionScore = (matches / maxLength) * 50;
        const wordScore = (wordMatches / correctSet.size) * 50;
        const totalScore = Math.round(positionScore + wordScore);
        
        // Generar correcciones
        const corrections = this.generateCorrections(userTranslation, correctTranslation, userWords, correctWords);
        
        return {
            score: totalScore,
            grade: this.getGrade(totalScore),
            corrections: corrections
        };
    }

    generateCorrections(userTranslation, correctTranslation, userWords, correctWords) {
        const corrections = [];
        
        // Comparación palabra por palabra
        const minLength = Math.min(userWords.length, correctWords.length);
        
        for (let i = 0; i < minLength; i++) {
            if (userWords[i] !== correctWords[i]) {
                corrections.push({
                    type: 'word',
                    position: i + 1,
                    user: userWords[i],
                    correct: correctWords[i],
                    message: `Palabra ${i + 1}: "${userWords[i]}" → "${correctWords[i]}"`
                });
            }
        }
        
        // Palabras faltantes
        if (userWords.length < correctWords.length) {
            corrections.push({
                type: 'missing',
                message: `Faltan ${correctWords.length - userWords.length} palabra(s) en tu traducción`
            });
        }
        
        // Palabras extra
        if (userWords.length > correctWords.length) {
            corrections.push({
                type: 'extra',
                message: `Tienes ${userWords.length - correctWords.length} palabra(s) de más`
            });
        }
        
        // Si no hay errores específicos, dar retroalimentación general
        if (corrections.length === 0) {
            corrections.push({
                type: 'perfect',
                message: '¡Excelente traducción! Todo parece correcto.',
                correct: true
            });
        }
        
        return corrections;
    }

    getGrade(score) {
        if (score >= 90) return { text: 'A+', color: 'high', message: '¡Excelente!' };
        if (score >= 80) return { text: 'A', color: 'high', message: '¡Muy bien!' };
        if (score >= 70) return { text: 'B', color: 'medium', message: 'Bien' };
        if (score >= 60) return { text: 'C', color: 'medium', message: 'Regular' };
        if (score >= 50) return { text: 'D', color: 'low', message: 'Necesita mejorar' };
        return { text: 'F', color: 'low', message: 'Sigue practicando' };
    }

    displayResults(correctTranslation, analysis) {
        // Mostrar traducción correcta
        this.correctTranslation.textContent = correctTranslation;
        
        // Mostrar puntuación
        const grade = analysis.grade;
        this.scoreDisplay.textContent = `${analysis.score}/100 - ${grade.text}`;
        this.scoreDisplay.className = `score ${grade.color}`;
        this.scoreDisplay.innerHTML += `<div style="font-size: 0.5rem; margin-top: 5px;">${grade.message}</div>`;
        
        // Mostrar correcciones
        this.corrections.innerHTML = '';
        analysis.corrections.forEach(correction => {
            const div = document.createElement('div');
            div.className = `correction-item ${correction.correct ? 'correct' : ''}`;
            div.textContent = correction.message;
            this.corrections.appendChild(div);
        });
        
        // Mostrar sección de resultados
        this.resultSection.style.display = 'grid';
        
        // Hacer scroll a resultados
        this.resultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    clearAll() {
        this.spanishText.value = '';
        this.englishText.value = '';
        this.resultSection.style.display = 'none';
        this.spanishText.focus();
    }

    showMessage(message, type) {
        // Crear elemento de mensaje temporal
        const messageDiv = document.createElement('div');
        messageDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            background: ${type === 'error' ? '#e74c3c' : '#27ae60'};
            color: white;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;
        messageDiv.textContent = message;
        
        document.body.appendChild(messageDiv);
        
        setTimeout(() => {
            messageDiv.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => messageDiv.remove(), 300);
        }, 3000);
    }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    new EnglishLearningApp();
});

// Agregar animación de salida para mensajes
const style = document.createElement('style');
style.textContent = `
    @keyframes slideOut {
        to {
            opacity: 0;
            transform: translateX(100%);
        }
    }
`;
document.head.appendChild(style);