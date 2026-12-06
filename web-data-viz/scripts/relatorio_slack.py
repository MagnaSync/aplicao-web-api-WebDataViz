import sys
import os
import json
from datetime import datetime
from fpdf import FPDF
from slack_sdk import WebClient
from slack_sdk.errors import SlackApiError
from dotenv import load_dotenv

# Carrega .env (produção) ou .env.dev (desenvolvimento) da raiz do web-data-viz
raiz_projeto = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
caminho_env = os.path.join(raiz_projeto, ".env") if os.path.exists(os.path.join(raiz_projeto, ".env")) else os.path.join(raiz_projeto, ".env.dev")
load_dotenv(caminho_env)


class RelatorioPDF(FPDF):
    def header(self):
        self.set_fill_color(15, 23, 42)  # Azul escuro institucional MagnaSync
        self.rect(0, 0, 210, 28, "F")
        self.set_text_color(255, 255, 255)
        self.set_font("Helvetica", "B", 15)
        self.set_xy(14, 7)
        self.cell(0, 7, "MAGNASYNC - MONITORAMENTO PACS", ln=True)
        self.set_font("Helvetica", "", 9)
        self.set_x(14)
        self.cell(0, 5, "Relatorio Preditivo de Capacidade e Armazenamento DICOM", ln=True)
        self.ln(10)

    def footer(self):
        self.set_y(-15)
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(100, 116, 139)
        data_geracao = datetime.now().strftime("%d/%m/%Y %H:%M")
        self.cell(0, 10, f"Gerado automaticamente pelo MagnaSync em {data_geracao} | Pagina {self.page_no()}", align="C")


def limpar_texto(texto):
    # Garante compatibilidade com fontes padrão do FPDF (Latin-1)
    return str(texto or "").encode("latin-1", "replace").decode("latin-1")


def gerar_pdf(dados, caminho_saida):
    pdf = RelatorioPDF()
    pdf.add_page()
    pdf.set_auto_page_break(auto=True, margin=20)

    # Identificação do Servidor
    pdf.set_text_color(15, 23, 42)
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, limpar_texto(f"Unidade Hospitalar: {dados.get('hospital', 'Unidade Hospitalar')}"), ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(0, 6, limpar_texto(f"Servidor Analisado: {dados.get('nomeExibicao') or dados.get('hostname')}"), ln=True)
    pdf.ln(4)

    # Faixa de Status
    status_texto = limpar_texto(dados.get("statusTexto", "Normal"))
    if "Crítico" in str(dados.get("statusTexto", "")) or "Bloqueio" in str(dados.get("statusTexto", "")):
        pdf.set_fill_color(254, 226, 226)
        pdf.set_text_color(185, 28, 28)
    elif "Atenção" in str(dados.get("statusTexto", "")):
        pdf.set_fill_color(254, 243, 199)
        pdf.set_text_color(180, 83, 9)
    else:
        pdf.set_fill_color(220, 252, 231)
        pdf.set_text_color(21, 128, 61)

    pdf.set_font("Helvetica", "B", 10)
    pdf.cell(0, 9, f"  STATUS OPERACIONAL: {status_texto}", border=0, ln=True, fill=True)
    pdf.ln(5)

    # Tabela de Indicadores Preditivos
    pdf.set_text_color(15, 23, 42)
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 8, "Indicadores de Capacidade e Projecao", ln=True)

    metricas = [
        ("Capacidade Total do Volume", f"{dados.get('capacidadeTotalGb')} GB"),
        ("Espaco Utilizado Atual", f"{dados.get('utilizadoAtualGb')} GB ({dados.get('ocupacaoPct')}%)"),
        ("Espaco Disponivel Livre", f"{dados.get('livreGb')} GB"),
        ("Limite Critico Configurado", f"{dados.get('limiteCriticoPct')}% ({dados.get('limiteGb')} GB)"),
        ("Margem Segura ate o Limite", f"{dados.get('margemGb')} GB"),
        ("Tendencia de Crescimento", f"+{dados.get('taxaCrescimentoGbDia')} GB/dia (media movel)"),
        ("Prazo Estimado ate Limite Critico", f"~{dados.get('diasRestantes')} dias ({limpar_texto(dados.get('dataEstimadaSaturacao'))})"),
    ]

    for rotulo, valor in metricas:
        pdf.set_font("Helvetica", "B", 9.5)
        pdf.set_fill_color(241, 245, 249)
        pdf.cell(95, 8, limpar_texto(f"  {rotulo}"), border=1, fill=True)
        pdf.set_font("Helvetica", "", 9.5)
        pdf.cell(87, 8, limpar_texto(f"  {valor}"), border=1, ln=True)

    pdf.ln(6)

    # Bloco de Recomendação Gerencial
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 8, "Recomendacao Gerencial (Gestao de TI / PACS)", ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.set_fill_color(248, 250, 252)
    pdf.multi_cell(0, 6, limpar_texto(dados.get("recomendacao", "")), border=1, fill=True)

    pdf.output(caminho_saida)


def main():
    if len(sys.argv) < 2:
        print("Payload JSON ausente.", file=sys.stderr)
        sys.exit(1)

    dados = json.loads(sys.argv[1])
    bot_token = os.environ.get("SLACK_BOT") or os.environ.get("SLACK_BOT_TOKEN")
    channel_id = (
        os.environ.get("SLACK_CHANNEL")
        or os.environ.get("SLACK_CHANNEL_ID")
        or os.environ.get("SLACK_CHANNEL_RELATORIO_ID")
    )

    if not bot_token or not channel_id:
        print("SLACK_BOT ou SLACK_CHANNEL nao configurados no .env.", file=sys.stderr)
        sys.exit(2)

    hostname = dados.get("hostname", "PACS-SRV")
    nome_arquivo = f"Relatorio_Capacidade_{hostname}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf"
    caminho_pdf = os.path.join(os.path.dirname(__file__), nome_arquivo)

    try:
        gerar_pdf(dados, caminho_pdf)

        client = WebClient(token=bot_token)
        client.files_upload_v2(
            channel=channel_id,
            file=caminho_pdf,
            title=f"Relatório Preditivo PACS - {hostname}",
            initial_comment=(
                f"*Relatório Preditivo de Armazenamento DICOM — {hostname}*\n"
                f"Ocupação atual: *{dados.get('ocupacaoPct')}%* | Previsão até limite crítico: *~{dados.get('diasRestantes')} dias*"
            ),
        )
        print("PDF enviado com sucesso para o Slack.")
    except SlackApiError as erro:
        print(f"Erro na API do Slack: {erro.response['error']}", file=sys.stderr)
        sys.exit(3)
    finally:
        if os.path.exists(caminho_pdf):
            os.remove(caminho_pdf)


if __name__ == "__main__":
    main()