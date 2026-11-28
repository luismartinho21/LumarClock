# ⏰ LumarClock - Despertador Brutal Anti-Soneca com Desafios

Um aplicativo moderno, ultra-potente e direto ao ponto concebido para acordar até os sonos mais pesados e anular qualquer procrastinação matinal:

1. **Sons de Altíssima Intensidade Acústica**:
   - 🎲 **Caos Aleatório (Anti-Habituação)**: Sorteia e troca dinamicamente entre frequências sonoras estridentes a cada despertar para que o cérebro nunca se acostume com o som do despertador.
   - 🚨 **Sirene Nuclear / Tornado**: Varredura senoidal estridente com subgrave de alta pressão.
   - 📢 **Klaxon do Apocalipse**: Subgrave violento de 75 Hz com corneta de emergência em varredura rápida.
   - ⚡ **Despertador Infernal (4 kHz)**: Beeps estroboscópicos de alta penetração no canal auditivo.
   - 🔥 **Alarme de Incêndio Industrial**: Padrão oficial *Temporal Code-3* de emergência.
   - 📣 **Buzina de Trem / Airhorn**: Acorde de metais cortante e agressivo.
   - 🔩 **Metal Screech / Feedback FM**: Dissonância áspera em alta frequência.
   - 💥 **Salto Caótico Multitom**: Frequências alternando a cada 110 ms para anular neuro-adaptação.
   - ☣ **Pulso Dissonante (Tritone)**: Intervalo musical de trítono calculado para acordar o córtex.

2. **Desafios Obrigatórios para Desligar (Anti-Zumbi)**:
   O alarme **não tem botão de soneca** e o som continua tocando até vencer os desafios configurados:
   - 🔢 **Cálculo Matemático**: Operações aritméticas progressivas com teclado numérico tátil.
   - 🧠 **Genius / Sequência Sonora de Memória**: Memorizar e repetir padrões de cores e tons.
   - ⌨️ **Digitação de Foco**: Digitar frases motivacionais sem errar.
   - 🎯 **Caça aos Alvos**: Tocar em botões que se teletransportam pela tela antes de sumirem.
   - 🔥 **Turbo Tap & Chacoalhar**: Encher barra de adrenalina tocando ou agitando o telemóvel.
   - 🎲 **Sorteio Aleatório**: Um desafio surpresa a cada manhã.
   - **Regra de Rodadas por Dificuldade**: Normal = 1 rodada | Difícil = 3 rodadas | Insano = 5 rodadas.

3. **Arquitetura Multiplataforma**:
   - **Web / PWA**: Funciona diretamente no navegador em qualquer telemóvel, tablet ou PC com a Web Audio API sintetizada em tempo real (zero latência e sem downloads externos de som).
   - **Android Nativo**: Suporte a AlarmManager exato em modo de repouso profundo (`setExactAndAllowWhileIdle`), `WakeLock` para ligar a tela com o telemóvel bloqueado, e serviço em primeiro plano prioritário.

---

## 🛠️ Tecnologias Utilizadas
- **React 19 + TypeScript**
- **Vite**
- **Tailwind CSS v4**
- **Capacitor 8**
- **Web Audio API**
- **Lucide Icons & Canvas Confetti**

---

## 🚀 Como Executar

### Desenvolvimento Local
```bash
npm install
npm run dev
```

### Compilar para Produção (Web)
```bash
npm run build
```
Os ficheiros estáticos serão gerados na pasta `dist/`, prontos para qualquer hospedagem (Vercel, Netlify, GitHub Pages, Apache/Nginx).

### Compilar App Android (.apk)
```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```
O APK instalável é gerado em `android/app/build/outputs/apk/debug/app-debug.apk`.
