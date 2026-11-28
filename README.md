# ⏰ DespertaBrabo - Despertador Inteligente com Desafios

Um aplicativo moderno e potente de despertador que:
1. **Acompanha o relógio e os ciclos de sono (90 minutos)** durante a noite e desperta você na **fase de sono leve** (janela inteligente), eliminando a inércia do sono, o cansaço ao acordar e a dor de cabeça.
2. **Toca sons de altíssima intensidade (Ultra Volume Boost)** com frequências acústicas penetrantes sintetizadas em tempo real via **Web Audio API** (Sirene Nuclear, Beep Infernal de 4kHz, Airhorn de Trem e Pulso Tritone).
3. **Bloqueia o desligamento até a conclusão de Desafios Mentais e Físicos**: nada de botão de soneca fácil! O som continuará tocando até você provar que seu cérebro acordou.

---

## 🚀 Funcionalidades Principais

### 🧠 1. Despertar Inteligente & Monitoramento do Sono
- **Algoritmo de Ciclos Ultradianos (90 min)**: Monitora os ciclos de sono (*Sono Leve N1/N2*, *Sono Profundo N3*, *Sono REM*).
- **Janela Flexível de Despertar (15m, 20m, 30m)**: Em vez de te arrancar abruptamente de um sono profundo na hora limite, o app identifica o momento exato em que você entra em sono leve e dispara o alarme.
- **Detecção Acústica de Movimento**: Analisa micro-movimentos nos lençóis e ruídos corporais com a Web Audio API (quando permitido) para confirmar que você já está na fase leve.
- **Calculadora de Ciclos**: Mostra exatamente a que horas você deve ir dormir ou acordar para completar 4, 5 ou 6 ciclos inteiros de sono restaurador.
- **Tela Noturna Minimalista AMOLED**: Relógio noturno de baixa luminosidade com protetor de tela, Wake Lock API (para não apagar) e sons relaxantes para adormecer (Chuva, Ruído Rosa, Ondas Alfa 432Hz e Fogueira com timer de desligamento automático).

### 🚨 2. Sistema de Som Ultra-Alto & Anti-Sono Pesado
- **Sintetizador Puro via Web Audio API**: Não depende de arquivos externos ou internet, com zero latência.
- **Compressão Dinâmica & Gain Booster**: Otimiza a saída de decibéis para furar qualquer sono pesado.
- **4 Tipos de Alarmes Estridentes**:
  - 🚨 **Sirene Nuclear / Tornado**: Varredura senoidal com subgrave cortante.
  - ⚡ **Despertador Infernal (4kHz)**: Frequência ressonante mais sensível ao ouvido humano.
  - 📢 **Buzina de Trem / Airhorn**: Harmonias metálicas agressivas.
  - ☣ **Pulso Dissonante (Tritone)**: Intervalo musical de alta tensão neuro-acústica.
- **Alerta Estroboscópico Visual**: Piscar rápido da tela para despertar a visão mesmo com olhos fechados.
- **Vibração Háptica**: Pulsos de vibração contínuos em dispositivos móveis compatíveis.

### 🧩 3. Desafios Obrigatórios para Desligar
O alarme **não tem botão de soneca** e o som **não para** até que você vença o desafio selecionado:
- 🔢 **Cálculo Matemático Mental**: Contas aritméticas progressivas (Níveis: Normal, Difícil e Insano) com teclado numérico tátil rápido.
- 🧠 **Genius Musical / Sequência de Memória**: Padrão de 4 a 6 passos luminosos e sonoros para testar a retenção cognitiva imediata.
- ⌨️ **Digitação de Foco**: Digitar frases motivacionais anti-procrastinação sem errar nenhuma letra.
- 🎯 **Caça aos Alvos / Reflexo**: Tocar em botões fugitivos que se teletransportam pela tela antes que desapareçam.
- 🔥 **Turbo Tap & Chacoalhar**: Encher uma barra de adrenalina através de toques furiosos ou agitação do acelerômetro do celular.
- 🎲 **Modo Aleatório**: Sorteia um desafio surpresa a cada manhã para seu cérebro nunca se acostumar!

---

## 🛠️ Tecnologias Utilizadas
- **React 19 + TypeScript**
- **Vite**
- **Tailwind CSS v4**
- **Web Audio API** (Sintetizadores modulares LFO, BiquadFilter, DynamicsCompressor, AnalyserNode)
- **Screen Wake Lock API** (Impede suspensão do sistema durante o sono)
- **Lucide Icons & Canvas Confetti**

---

## 🏃 Como Rodar o Projeto

No terminal do projeto:

```bash
# Iniciar o servidor de desenvolvimento
npm run dev
```

Abra no navegador em `http://localhost:5173`.
Também pode ser instalado como Web App no celular adicionando à tela inicial!
