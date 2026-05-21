# Como testar o app no celular (Expo Go)

## Pré-requisitos

| Item | Detalhe |
|---|---|
| Node.js | 18 ou superior |
| Expo CLI | `npm install -g expo-cli` (opcional — `npx expo` funciona sem ele) |
| Expo Go | Instalar no celular antes de começar |
| Rede | Celular e PC na **mesma rede Wi-Fi** |
| Backend | Rodando na máquina de desenvolvimento |

---

## Passo 1 — Instalar o Expo Go no celular

- **Android**: [Play Store → "Expo Go"](https://play.google.com/store/apps/details?id=host.exp.exponent)
- **iOS**: [App Store → "Expo Go"](https://apps.apple.com/app/expo-go/id982107779)

---

## Passo 2 — Subir o backend

Abra um terminal na raiz do `Erp-back-end` e rode:

```bash
mvn spring-boot:run
```

Aguarde a mensagem `Started ErpOmnichannelApplication`. O backend ficará em `http://localhost:8080`.

---

## Passo 3 — Descobrir o IP da máquina na rede local

O celular não consegue acessar `localhost` — ele precisa do IP real da máquina na rede Wi-Fi.

**Windows (PowerShell):**
```powershell
Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.PrefixOrigin -eq "Dhcp" } | Select-Object IPAddress, InterfaceAlias
```

**macOS / Linux:**
```bash
ipconfig getifaddr en0   # macOS
ip route get 1 | awk '{print $7}'  # Linux
```

O IP tem formato `192.168.x.x` ou `10.x.x.x`.

---

## Passo 4 — Configurar o arquivo `.env`

Na raiz da pasta `Erp-mobile`, copie o arquivo de exemplo e edite:

```bash
# Copiar o template
cp .env.example .env
```

Abra `.env` e ajuste a variável com o IP obtido no passo anterior:

```env
EXPO_PUBLIC_API_BASE_URL=http://192.168.15.149:8080/api/v1
#                                ↑ substitua pelo IP real da sua máquina
```

> **Emulador Android** (Android Studio): use `http://10.0.2.2:8080/api/v1`
> **Simulador iOS** (Xcode, somente macOS): use `http://localhost:8080/api/v1`

---

## Passo 5 — Instalar dependências (só na primeira vez)

```bash
cd Erp-mobile
npm install
```

---

## Passo 6 — Subir o Metro Bundler

```bash
npx expo start
```

O terminal exibirá um QR code e um menu interativo:

```
› Metro waiting on exp://192.168.15.149:8081
› Scan the QR code above with Expo Go (Android) or the Camera app (iOS)

› Press a │ open Android
› Press i │ open iOS simulator
› Press w │ open web

› Press r │ reload app
› Press m │ toggle menu
```

---

## Passo 7 — Abrir no celular

**Android:**
1. Abra o app **Expo Go**
2. Toque em **"Scan QR Code"**
3. Aponte para o QR code no terminal

**iOS:**
1. Abra a **câmera nativa** do iPhone
2. Aponte para o QR code
3. Toque na notificação que aparece para abrir no Expo Go

O app carrega automaticamente. Qualquer alteração no código recarrega em tempo real.

---

## Problemas comuns

### App abre mas não conecta ao backend (erro de rede)

- Confirme que celular e PC estão na mesma rede Wi-Fi
- Verifique o IP no `.env` (`EXPO_PUBLIC_API_BASE_URL`)
- Confirme que o backend está rodando (`http://<SEU-IP>:8080/api/v1/health`)
- Verifique se o firewall do Windows está bloqueando a porta 8080:
  ```powershell
  # Liberar porta 8080 no firewall (rodar como Administrador)
  New-NetFirewallRule -DisplayName "ERP Backend 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow
  ```

### QR code não abre / "Network response timed out"

- Pressione `s` no terminal do Expo para alternar para **modo tunnel** (usa ngrok, funciona em redes diferentes)
- Ou use `npx expo start --tunnel`

### "EXPO_PUBLIC_API_BASE_URL nao definida"

O arquivo `.env` não existe ou está vazio. Refaça o Passo 4.

### Mudei o IP mas o app ainda usa o antigo

Variáveis `EXPO_PUBLIC_*` são lidas no build. Pare o Metro (`Ctrl+C`), edite o `.env` e rode `npx expo start` novamente.

---

## Fluxo de login padrão (ambiente dev)

| Campo | Valor |
|---|---|
| E-mail | `admin@erp.local` |
| Senha | `Admin@123` |

> Credenciais definidas em `Erp-back-end/src/main/resources/application-dev.yml` → seção `seed`.

---

## Referência rápida de URLs

| Ambiente | `EXPO_PUBLIC_API_BASE_URL` |
|---|---|
| Dispositivo físico (Wi-Fi atual) | `http://192.168.15.149:8080/api/v1` |
| Emulador Android Studio | `http://10.0.2.2:8080/api/v1` |
| Simulador iOS (macOS) | `http://localhost:8080/api/v1` |
| Túnel (redes diferentes) | gerado automaticamente pelo `--tunnel` |
