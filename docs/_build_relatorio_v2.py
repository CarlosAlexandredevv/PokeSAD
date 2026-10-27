# -*- coding: utf-8 -*-
"""Relatório V2 de SAD. Gerado a partir dos números medidos em data/pool.json e no motor."""

from reportlab.graphics.shapes import Drawing, Rect, String
from reportlab.lib.colors import Color, HexColor, white
from reportlab.lib.enums import TA_JUSTIFY, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
    KeepTogether,
    CondPageBreak,
)

pdfmetrics.registerFont(TTFont("Arial", r"C:\Windows\Fonts\arial.ttf"))
pdfmetrics.registerFont(TTFont("Arial-Bold", r"C:\Windows\Fonts\arialbd.ttf"))

INK = HexColor("#1C1917")
MUTED = HexColor("#57534E")
LINE = HexColor("#D6D3D1")
PAPER = HexColor("#FAFAF9")
BAND = HexColor("#1C1917")
ACCENT = HexColor("#9A3412")
ROW = HexColor("#F5F5F4")
BAR = HexColor("#9A3412")
SOFT = HexColor("#FEF2F2")

OUT = r"C:\Users\kingc\Documents\GitHub\PokeSAD\docs\relatorio-v2-sad.pdf"


def S(name, **kw):
    base = dict(fontName="Arial", textColor=INK, leading=13)
    base.update(kw)
    return ParagraphStyle(name, **base)


styles = {
    "kicker": S("kicker", fontName="Arial-Bold", fontSize=8, textColor=ACCENT, leading=10, tracking=0.4),
    "title": S("title", fontName="Arial-Bold", fontSize=18, leading=22, spaceAfter=2),
    "sub": S("sub", fontSize=10, textColor=MUTED, leading=13, spaceAfter=2),
    "meta": S("meta", fontSize=9, leading=12, textColor=INK),
    "h": S("h", fontName="Arial-Bold", fontSize=12, leading=15, spaceBefore=8, spaceAfter=4, textColor=INK),
    "body": S("body", fontSize=9.5, leading=12.6, alignment=TA_JUSTIFY, spaceAfter=6),
    "bridge": S("bridge", fontSize=9.5, leading=12.6, alignment=TA_JUSTIFY, spaceBefore=2, spaceAfter=2, textColor=INK),
    "cap": S("cap", fontSize=8, leading=10.5, textColor=MUTED, spaceBefore=1, spaceAfter=7),
    "th": S("th", fontName="Arial-Bold", fontSize=7.5, leading=9.5, textColor=white),
    "td": S("td", fontSize=7.5, leading=9.5, textColor=INK),
    "tdb": S("tdb", fontName="Arial-Bold", fontSize=7.5, leading=9.5, textColor=INK),
    "label": S("label", fontName="Arial-Bold", fontSize=9, leading=11, textColor=ACCENT, spaceBefore=5, spaceAfter=1),
    "ficha": S("ficha", fontSize=9, leading=11.8, alignment=TA_JUSTIFY, spaceAfter=1),
    "ex": S("ex", fontSize=8.5, leading=11, alignment=TA_LEFT, leftIndent=8, spaceAfter=1),
    "foot": S("foot", fontSize=8, leading=10, textColor=MUTED),
}


def P(text, style="body"):
    return Paragraph(text, styles[style])


def header_footer(canvas, doc):
    canvas.saveState()
    w, h = A4
    canvas.setFillColor(BAND)
    canvas.rect(0, h - 8 * mm, w, 8 * mm, fill=1, stroke=0)
    canvas.setFillColor(ACCENT)
    canvas.rect(0, h - 9.2 * mm, w, 1.2 * mm, fill=1, stroke=0)
    canvas.setFillColor(white)
    canvas.setFont("Arial", 8)
    canvas.drawString(16 * mm, h - 5.4 * mm, "Sistemas de Apoio à Decisão  ·  Profa. Ma. Rafaella Fernandes")
    canvas.setFont("Arial", 8)
    canvas.drawRightString(w - 16 * mm, h - 5.4 * mm, "Entrega V2")
    canvas.setFillColor(LINE)
    canvas.rect(0, 0, w, 10 * mm, fill=1, stroke=0)
    canvas.setFillColor(MUTED)
    canvas.setFont("Arial", 8)
    canvas.drawString(16 * mm, 4.2 * mm, "PokeSAD  ·  dados e ficha do modelo")
    canvas.drawRightString(w - 16 * mm, 4.2 * mm, f"{doc.page}")
    canvas.restoreState()


def table(headers, rows, col_widths):
    data = [[P(h, "th") for h in headers]]
    for row in rows:
        data.append([P(cell, "tdb" if i == 0 else "td") for i, cell in enumerate(row)])
    tbl = Table(data, colWidths=col_widths, repeatRows=1)
    style = [
        ("BACKGROUND", (0, 0), (-1, 0), BAND),
        ("TEXTCOLOR", (0, 0), (-1, 0), white),
        ("FONTNAME", (0, 0), (-1, 0), "Arial-Bold"),
        ("BACKGROUND", (0, 1), (-1, -1), white),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ("GRID", (0, 0), (-1, -1), 0.3, LINE),
        ("ALIGN", (1, 1), (-1, -1), "CENTER"),
    ]
    for i in range(1, len(data)):
        if i % 2 == 0:
            style.append(("BACKGROUND", (0, i), (-1, i), ROW))
    tbl.setStyle(TableStyle(style))
    return tbl


def matchup_chart():
    rows = [("4x", 74), ("2x", 209), ("1x", 501), ("0,5x", 144), ("0,25x", 80), ("0x", 17)]
    drawing = Drawing(470, 132)
    left = 46
    usable = 360
    top = 116
    for i, (lab, val) in enumerate(rows):
        y = top - i * 20
        drawing.add(String(4, y, lab, fontName="Arial", fontSize=8, fillColor=INK))
        drawing.add(Rect(left, y - 2, usable * val / 501, 11, fillColor=BAR, strokeColor=BAR))
        drawing.add(String(left + usable * val / 501 + 6, y, str(val), fontName="Arial-Bold", fontSize=8, fillColor=INK))
    return drawing


def build():
    story = []
    story.append(P("RELATÓRIO DE PROJETO", "kicker"))
    story.append(P("PokeSAD — qual Pokémon entra no time", "title"))
    story.append(P("Dados (coleta, tratamento e análise) e ficha do modelo", "sub"))
    story.append(Spacer(1, 3))
    meta = [
        [P("Integrantes", "th"), P("Carlos Alexandre e Cilas Miguel", "td")],
        [P("Decisão apoiada", "th"), P("Escolher o Pokémon da próxima vaga: completar o time ou enfrentar um oponente.", "td")],
        [P("Data", "th"), P("27 de outubro de 2026", "td")],
        [P("Dados completos", "th"), P("https://poke-sad.vercel.app/pool.json", "td")],
    ]
    meta_tbl = Table(meta, colWidths=[32 * mm, 146 * mm])
    meta_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), BAND),
        ("BACKGROUND", (1, 0), (1, -1), PAPER),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ("GRID", (0, 0), (-1, -1), 0.3, LINE),
        ("FONTNAME", (1, 0), (1, -1), "Arial"),
    ]))
    story.append(meta_tbl)

    story.append(P("1. Decisão e contexto", "h"))
    story.append(P(
        "Quem decide é o treinador que usa o sistema. A decisão é qual Pokémon ocupa a próxima vaga de um time de até seis. "
        "No modo complementar, o time já tem de um a cinco Pokémon e a vaga precisa cobrir o que ainda falta. "
        "No modo oponente, há de um a seis Pokémon adversários, conhecidos pelos tipos, e o time do usuário pode estar vazio. "
        "A escolha importa porque a regra de tipos não é uma lista: são 18 tipos, cada ataque vale 0, 0,5, 1 ou 2 contra cada tipo do defensor, "
        "e o produto chega a 0, 0,25, 0,5, 1, 2 ou 4. Com 1.025 espécies, comparar uma a uma não cabe na hora de montar o time. "
        "O sistema ordena e explica. A decisão final continua com o usuário."
    ))
    story.append(P(
        "<b>Por isso</b> a base não é um histórico de batalhas. A decisão usa tipos e a soma dos stats base (BST), que são públicos e estáveis. "
        "Coletamos a Pokédex nacional e fixamos a tabela de tipos que transforma esses dados em ranking."
    , "bridge"))

    story.append(P("2. Coleta", "h"))
    story.append(P(
        "As duas fontes são externas. Não há planilha interna nem base própria do grupo. "
        "O acesso é HTTPS, sem chave, pela PokéAPI (pokeapi.co). O script <font face='Arial'>scripts/build-pool.ts</font> lê o campo "
        "<font face='Arial'>count</font> de <font face='Arial'>/pokemon-species</font> e, em lotes de 20, busca "
        "<font face='Arial'>/pokemon/{id}</font> de 1 até esse total. Erro 429 ou 5xx tenta de novo até cinco vezes, com espera crescente. "
        "Entre lotes há uma pausa de 200 ms. A coleta é um instantâneo: não há rotina diária. Uma geração nova entra quando o script roda outra vez e o <font face='Arial'>count</font> sobe. "
        "Em execução, o ranking não chama a API. Lê o arquivo gerado."
    ))
    story.append(table(
        ["Fonte", "Variável", "Formato", "Frequência"],
        [
            ["PokéAPI /pokemon-species", "count da dex nacional", "JSON, um inteiro", "A cada geração do pool"],
            ["PokéAPI /pokemon/{id}", "id, nome, tipos, 6 stats, sprites", "JSON por espécie", "Uma vez por id, de 1 a 1.025"],
            ["Tabela de tipos no código", "multiplicador de um tipo contra outro", "18×18, valores 0, 0,5, 1 ou 2", "Fixa; muda só se a regra mudar"],
        ],
        [42 * mm, 48 * mm, 48 * mm, 40 * mm],
    ))
    story.append(P(
        "Tabela 1. Fontes usadas pelo modelo. O arquivo tratado tem 1.025 registros e seis campos (356.801 bytes na origem) e está publicado em https://poke-sad.vercel.app/pool.json.",
        "cap",
    ))
    story.append(P(
        "Amostra do que ficou guardado, Bulbasaur: id 1, nome bulbasaur, tipos grass e poison, BST 318, "
        "URL do GIF de batalha e URL da arte oficial. O mesmo molde vale para as outras 1.024 espécies.",
        "body",
    ))
    story.append(P(
        "<b>Por isso</b> o tratamento precisa cortar forma alternativa, sprite vazio e campo que o modelo não lê. "
        "Sem esse corte, o ranking misturaria a mesma espécie mais de uma vez e carregaria movimentos que a decisão não usa."
    , "bridge"))

    story.append(P("3. Tratamento", "h"))
    story.append(P(
        "O arquivo final foi medido registro a registro. Há 1.025 ids, de 1 a 1.025, sem buraco e sem id repetido. "
        "Há 1.025 nomes distintos. Todo Pokémon tem um ou dois tipos: 499 de um tipo e 526 de dois. Nenhum ficou sem tipo. "
        "O BST vai de 175 a 720, com média 427,7. Nenhum registro ficou sem sprite."
    ))
    story.append(table(
        ["Problema", "Antes", "Tratamento", "Depois"],
        [
            ["Forma repetida", "A API separa mega, regional e Gmax como outro Pokémon", "Limite = count de species; só ids 1 a 1.025", "1.025 espécies, 0 nomes duplicados"],
            ["Sprite nulo", "14 espécies sem GIF do Showdown (ids 990–995, 1006, 1008, 1010, 1017, 1022–1025)", "Cadeia: GIF, arte oficial, sprite clássico, URL padrão", "0 sem imagem; 1.011 GIFs e 14 artes"],
            ["Formato cru", "Tipos e stats aninhados; dezenas de campos (golpes, habilidades)", "Projeção: id, nome, tipos, BST, dois sprites", "Seis campos. Bulbasaur: BST 318"],
            ["Slug com hífen", "76 nomes oficiais com hífen (mr-mime, nidoran-f, deoxys-normal)", "O hífen fica; a chave é o id. A tela só capitaliza", "76 slugs estáveis, sem virar duplicata"],
        ],
        [28 * mm, 52 * mm, 52 * mm, 46 * mm],
    ))
    story.append(P(
        "Tabela 2. Problemas de qualidade encontrados no pool e o estado medido depois do script.",
        "cap",
    ))
    story.append(P(
        "Exemplo, Bulbasaur. Antes, a API entrega os tipos dentro de <font face='Arial'>types[].type.name</font> "
        "(grass, poison) e os stats em seis itens. A soma desses seis stats é o que o arquivo guarda: 45 + 49 + 49 + 65 + 65 + 45 = 318. "
        "Golpes, habilidades e índices de jogo são descartados. O GIF de batalha existe nesse caso, então o campo sprite aponta para o Showdown; "
        "a arte oficial vai para o outro campo. Nas 14 espécies sem GIF, o primeiro campo recebe a arte oficial em vez de ficar nulo."
    ))
    story.append(P(
        "<b>Por isso</b> a análise abaixo usa só tipo e BST, já consistentes. A pergunta deixa de ser se o dado existe e passa a ser o que ele muda na escolha."
    , "bridge"))

    story.append(P("4. Análise", "h"))
    story.append(P(
        "<b>Contra um Charizard, a dex inteira responde?</b> Charizard é fogo/voador. Para cada uma das 1.025 espécies calculamos o melhor multiplicador entre os tipos dela. "
        "Pedra contra fogo e contra voador vale 2 × 2 = 4. As 74 espécies de tipo Pedra caem todas no 4x. Quase metade da dex (501, 48,9%) é neutra. "
        "Outras 241 (23,5%) atacam com 0,5x, 0,25x ou 0x."
    ))
    story.append(matchup_chart())
    story.append(P(
        "Figura 1. Melhor multiplicador de cada espécie contra Charizard (fogo/voador). Soma das barras = 1.025.",
        "cap",
    ))
    story.append(P(
        "Conclusão: ordenar a dex por BST colocaria lendas neutras na frente de quem realmente acerta o oponente. O ranking precisa filtrar por tipo antes de olhar o poder base."
    ))
    story.append(P(
        "<b>O tipo mais comum é o que mais fecha buraco no time?</b> Contamos espécies por tipo e, à parte, quantos dos 18 tipos cada tipo atacante acerta com 2x ou mais. "
        "Água é o tipo mais presente (154) e acerta 3 tipos. Normal é o segundo (131) e não acerta nenhum com vantagem. "
        "Lutador e Terrestre acertam 5, com 73 e 75 espécies. Dragão, comum em Pokémon de BST alto (70 espécies), acerta só Dragão."
    ))
    story.append(table(
        ["Tipo atacante", "Espécies no pool", "Tipos que acerta com 2x (de 18)"],
        [
            ["Terrestre", "75", "5"],
            ["Lutador", "73", "5"],
            ["Fogo", "81", "4"],
            ["Gelo", "48", "4"],
            ["Pedra", "74", "4"],
            ["Água", "154", "3"],
            ["Dragão", "70", "1"],
            ["Normal", "131", "0"],
        ],
        [50 * mm, 64 * mm, 64 * mm],
    ))
    story.append(P(
        "Tabela 3. Recorte dos 18 tipos: os dois que mais cobrem, os de cobertura 4, o mais frequente, o de pior cobertura ofensiva entre os de BST alto, e o segundo mais frequente. Os outros dez tipos cobrem 2 ou 3.",
        "cap",
    ))
    story.append(P(
        "Conclusão: completar o time pelo tipo mais comum não fecha as lacunas. O modo complementar tem de contar tipos ainda descobertos, não a popularidade do tipo no pool."
    ))
    q3 = []
    q3.append(P(
        "<b>No modo complementar, o maior BST leva a vaga?</b> Time de Venusaur (planta/veneno), Charizard (fogo/voador) e Blastoise (água). "
        "Esses três já cobrem 10 dos 18 tipos com golpe de 2x. Ficam descobertos normal, elétrico, veneno, voador, psíquico, fantasma, dragão e noturno. "
        "O motor, com pesos padrão, devolve este topo:"
    ))
    q3.append(table(
        ["#", "Candidato", "Tipos", "Ataque", "Defesa", "Stats", "Score"],
        [
            ["1", "Iron Treads", "terrestre/aço", "0,25", "1,00", "0,95", "72,25"],
            ["2", "Ting-Lu", "noturno/terrestre", "0,50", "0,75", "0,95", "72,25"],
            ["3", "Krookodile", "terrestre/noturno", "0,50", "0,75", "0,865", "69,70"],
            ["4", "Dialga", "aço/dragão", "0,125", "1,00", "1,00", "69,38"],
            ["5", "Archaludon", "aço/dragão", "0,125", "1,00", "1,00", "69,38"],
        ],
        [10 * mm, 32 * mm, 36 * mm, 22 * mm, 22 * mm, 22 * mm, 22 * mm],
    ))
    q3.append(P(
        "Tabela 4. Top 5 do modo complementar para o trio inicial, pesos padrão (ataque 0,35, defesa 0,35, stats 0,30, redundância 0,20). Redundância = 0 nos cinco.",
        "cap",
    ))
    q3.append(P(
        "A conta do primeiro colocado fecha: 100 × (0,35×0,25 + 0,35×1,00 + 0,30×0,95 − 0,20×0) = 72,25. "
        "Dialga tem o maior BST do grupo (680, stats no teto), mas ataque 0,125, e fica atrás. "
        "Iron Treads e Ting-Lu empatam em score e em BST (570); o desempate é o menor número da Pokédex (990 antes de 1003). "
        "As três frases que a tela escreveria para Iron Treads são: amplia a cobertura contra Fogo, Elétrico e Gelo; nenhum tipo dele se repete no time; BST 570, 95% do teto de 600."
    ))
    q3.append(P(
        "Conclusão: a vaga não vai para o mais forte. Vai para quem combina cobertura, resistência e poder, nessa ponderação."
    ))
    q3.append(P(
        "<b>Por isso</b> o modelo é multicritério. Um único número (BST, ou só o multiplicador) responde mal às duas perguntas da decisão. "
        "A ficha abaixo registra como os quatro critérios viram o ranking."
    , "bridge"))
    story.append(KeepTogether(q3))

    story.append(PageBreak())
    story.append(P("5. Ficha do modelo", "h"))
    story.append(P("Decisão apoiada", "label"))
    story.append(P(
        "O usuário decide qual Pokémon ocupa a próxima vaga do time, para completar a cobertura do time ou para enfrentar o oponente informado.",
        "ficha",
    ))
    story.append(P("Decisor", "label"))
    story.append(P(
        "O treinador que monta o time. Ele precisa ver a ordem, o score, os quatro componentes e pelo menos três frases, para aceitar a sugestão ou trocar de candidato.",
        "ficha",
    ))
    story.append(P("Tipo de modelo e por quê", "label"))
    story.append(P(
        "Multicritério. A decisão compara candidatos em quatro critérios com pesos, e não prevê o vencedor de uma batalha: não há histórico de resultados para um modelo preditivo. "
        "A saída é um ranking, que recomenda uma ordem. Os dados tratados (tipos e BST) são exatamente as entradas desses critérios. "
        "Simulação de turnos ficaria fora do que foi coletado.",
        "ficha",
    ))
    story.append(P("Entradas", "label"))
    story.append(P(
        "Ids e tipos do time (1 a 5 no modo complementar; 0 a 5 no modo oponente). Tipos do oponente (1 a 6, só no modo oponente). "
        "Tipos e BST de cada candidato do pool. Pesos de ataque, defesa e stats, informados de 0 a 10 e normalizados para somar 1. "
        "Peso da redundância, de 0 a 0,30 (padrão 0,20). Filtros opcionais de região e de box não mudam a fórmula: só restringem quem entra na conta.",
        "ficha",
    ))
    story.append(P("Saída", "label"))
    story.append(P(
        "Top 5 com score de 0 a 100, componentes (ataque, defesa, stats, redundância) e no mínimo três justificativas geradas por regra. "
        "Se o time tem menos de seis, a tela também mostra uma prévia do time completo.",
        "ficha",
    ))
    story.append(P("Método, pesos ou regras", "label"))
    story.append(P(
        "Escala do multiplicador m: s(m) = 0 se m = 0; s(m) = (log2(m) + 2) / 4 se m &gt; 0. Assim, 0, 0,25, 0,5, 1, 2 e 4 viram 0, 0, 0,25, 0,50, 0,75 e 1. "
        "No modo oponente, o ataque do candidato é a média, por alvo, do maior s(m) entre os tipos dele; a defesa é a média de 1 menos o maior s(m) dos tipos do alvo contra ele. "
        "No modo complementar, o ataque é a fração dos tipos ainda não cobertos (ninguém do time tem multiplicador de pelo menos 2) que o candidato acerta com 2 ou mais; "
        "se o time já cobre tudo, o ataque vale 1. A defesa é a fração das fraquezas críticas do time que o candidato resiste (multiplicador menor que 1). "
        "Stats = mínimo entre BST/600 e 1. Redundância = tipos do candidato que já estão no time, divididos pelo número de tipos dele (0 se não há time). "
        "Score = 100 × (0,35×ataque + 0,35×defesa + 0,30×stats − 0,20×redundância), nos pesos padrão, limitado a 0–100. "
        "Desempate: maior BST, depois menor id. O time de seis é guloso: entra o primeiro, o ranking é recalculado, e isso segue até seis vagas.",
        "ficha",
    ))
    story.append(P("Premissas e limitações", "label"))
    story.append(P(
        "O ataque do Pokémon são os próprios tipos. O oponente também é só tipo: golpe, habilidade, item, natureza, nível, EV e IV não entram. "
        "Formas alternativas ficam de fora. A mesma entrada com os mesmos pesos produz o mesmo ranking. Nenhuma IA altera a ordem; o texto da justificativa sai de regras. "
        "A tabela de tipos está escrita no código. O script do pool ainda não a baixa de /type.",
        "ficha",
    ))
    story.append(P("Validação", "label"))
    story.append(P(
        "Teste automático do caso fixo: modo oponente, oponente Charizard, sem time, pesos padrão. "
        "Golem (pedra/terra, BST 495) deve dar ataque 1,00, defesa 0,75, stats 0,825 e score 86,0. "
        "Gyarados (água/voador, BST 540) deve dar ataque 0,75, defesa 0,50, stats 0,900 e score 70,75. "
        "O teste em src/features/engine/recommend.test.ts reproduz esses quatro números de cada um. "
        "Na tela, os componentes ficam visíveis para o usuário refazer a conta. Outros testes cobrem box vazia, cruzamento de box com região e a exclusão de quem já está no time.",
        "ficha",
    ))
    story.append(P(
        "<b>Por isso</b> o exemplo a seguir é uma execução desse método, com a mesma função que a tela chama, e não um ranking desenhado à mão."
    , "bridge"))

    story.append(PageBreak())
    story.append(P("6. Exemplo de saída", "h"))
    story.append(P(
        "Cenário na tela de decisão: modo oponente, oponente Charizard, time do usuário vazio, pesos padrão, sem filtro de região e sem restringir à box. "
        "O que o usuário vê no topo do ranking:"
    ))
    story.append(table(
        ["#", "Pokémon", "Tipos", "Ataque", "Defesa", "Stats", "Score"],
        [
            ["1", "Tyranitar", "pedra/noturno", "1,00", "0,75", "1,00", "91,25"],
            ["2", "Diancie", "pedra/fada", "1,00", "0,75", "1,00", "91,25"],
            ["3", "Iron Boulder", "pedra/psíquico", "1,00", "0,75", "0,983", "90,75"],
            ["4", "Regirock", "pedra", "1,00", "0,75", "0,967", "90,25"],
            ["5", "Nihilego", "pedra/veneno", "1,00", "0,75", "0,95", "89,75"],
        ],
        [10 * mm, 32 * mm, 36 * mm, 22 * mm, 22 * mm, 22 * mm, 22 * mm],
    ))
    story.append(P(
        "Tabela 5. Top 5 exibido para Charizard sozinho. Redundância = 0, porque não há time. Tyranitar e Diancie empatam em score e em BST (600); o id 248 fica na frente do 719.",
        "cap",
    ))
    story.append(P("Justificativas do 1º colocado, Tyranitar, como a tela escreve:", "body"))
    story.append(P("• Atinge CHARIZARD com dano super efetivo (4x) usando tipo Pedra.", "ex"))
    story.append(P("• Resiste a ataques do tipo Fogo (0,5x) de CHARIZARD.", "ex"))
    story.append(P("• Poder base excelente com BST 600 (100% do teto competitivo).", "ex"))
    story.append(Spacer(1, 4))
    story.append(P(
        "Golem, o caso do teste, tem o mesmo ataque (1,00) e a mesma defesa (0,75), mas BST 495, stats 0,825 e score 86,0. "
        "Por isso não aparece neste top 5: a Pedra resolve o oponente, e o BST separa as 74 espécies que empatam no ataque. "
        "Gyarados fica em 70,75 porque Água contra fogo/voador vale 2x, não 4x. "
        "A prévia gulosa do time de seis, nesse cenário, começa em Tyranitar, Zekrom, Diancie, Iron Boulder, Nihilego e Archeops."
    ))
    story.append(P(
        "<b>Por isso</b> o limite do modelo aparece neste próprio exemplo: Iron Boulder está no topo por tipo e BST, sem que o sistema saiba se ele aprende um golpe de Pedra. "
        "O que falta até a próxima entrega é deixar essa premissa explícita para quem usa, e tornar a tabela de tipos tão rastreável quanto o pool."
    , "bridge"))

    story.append(P("7. Limites e próximos passos", "h"))
    story.append(P(
        "O modelo não cobre golpe específico, habilidade, item, clima, terreno, ordem de turno nem forma regional, mega ou Gmax. "
        "Não estima probabilidade de vitória. Nomes continuam no slug em inglês da API; a tela só capitaliza. "
        "Os sprites são URL, não arquivo local. A tabela 18×18 está transcrita no código: se uma relação de dano divergir da API, o pool pode ser regerado e a tabela não."
    ))
    story.append(P(
        "Até a próxima entrega: gerar a tabela de tipos no mesmo script do pool, a partir de <font face='Arial'>/type</font>, e gravar a origem ao lado de data/pool.json; "
        "acrescentar ao teste automático o caso do trio inicial (Tabela 4), para o modo complementar ficar tão conferido quanto o de Charizard; "
        "e manter, na tela, a frase de premissa de que o ataque considerado é o tipo, não o moveset."
    ))
    story.append(P(
        "<b>Por isso</b> a próxima entrega não amplia a decisão. Ela fecha a rastreabilidade da tabela e a prova do segundo modo, que esta V2 já formulou e já rodou."
    , "bridge"))

    doc = BaseDocTemplate(
        OUT,
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title="PokeSAD — Relatório V2",
        author="Carlos Alexandre e Cilas Miguel",
    )
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="body", showBoundary=0)
    doc.addPageTemplates([PageTemplate(id="main", frames=[frame], onPage=header_footer)])
    doc.build(story)
    print(OUT)


if __name__ == "__main__":
    build()
