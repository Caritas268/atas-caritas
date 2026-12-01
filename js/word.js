/* Gera o arquivo Word (.docx) usando o modelo timbrado da Loja (modelo-ata.docx). */
(function () {
  const FONTE = 'Ebrima';
  /* "∴" em Cardo (embutida no modelo e disponível no Google Docs): a fonte anterior tinha
     linhas muito altas, e no Drive/Google Docs as linhas com o símbolo ficavam mais espaçadas. */
  const SIMBOLO = 'Cardo';
  const fontes = (f) => '<w:rFonts w:ascii="' + f + '" w:cs="' + f + '" w:eastAsia="' + f + '" w:hAnsi="' + f + '"/>';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function run(texto, b, i) {
    // separa o "∴" para usar a fonte de símbolos embutida no modelo (como nas atas originais)
    return String(texto).split(/(∴+)/).filter((x) => x !== '').map((parte) => {
      const fonte = /^∴+$/.test(parte) ? SIMBOLO : FONTE;
      const sz = fonte === SIMBOLO ? 20 : 22;
      return '<w:r><w:rPr>' + fontes(fonte) +
        (b ? '<w:b w:val="1"/><w:bCs w:val="1"/>' : '') + (i ? '<w:i w:val="1"/><w:iCs w:val="1"/>' : '') +
        '<w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/></w:rPr><w:t xml:space="preserve">' + esc(parte) + '</w:t></w:r>';
    }).join('');
  }

  /* Espaçamento EXATO (18 pt) em todas as linhas: o "∴" usa outra fonte, e com o
     espaçamento automático as linhas que têm o símbolo ficavam mais altas que as outras. */
  const ENTRELINHA = '<w:spacing w:before="0" w:after="0" w:line="360" w:lineRule="exact"/>';
  function paragrafo(p) {
    if (p.vazio) return '<w:p><w:pPr>' + ENTRELINHA + '<w:jc w:val="both"/><w:rPr>' + fontes(FONTE) + '<w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:pPr></w:p>';
    const pPr = p.titulo
      ? '<w:pPr><w:spacing w:before="0" w:after="360" w:line="360" w:lineRule="exact"/><w:jc w:val="left"/><w:rPr>' + fontes(FONTE) + '</w:rPr></w:pPr>'
      : '<w:pPr>' + ENTRELINHA + '<w:jc w:val="both"/><w:rPr>' + fontes(FONTE) + '<w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:pPr>';
    return '<w:p>' + pPr + p.runs.map((r) => run(r.t, r.b, r.i)).join('') + '</w:p>';
  }

  /* Nome da assinatura: o "∴" também vai na fonte de símbolos, no mesmo tamanho (9 pt) */
  function assinatura(t) {
    const rpr = (f) => '<w:rPr>' + fontes(f) + '<w:b w:val="1"/><w:bCs w:val="1"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr>';
    return String(t || '').split(/(∴+)/).map((x) => /^∴+$/.test(x)
      ? '</w:t></w:r><w:r>' + rpr(SIMBOLO) + '<w:t>' + x + '</w:t></w:r><w:r>' + rpr(FONTE) + '<w:t xml:space="preserve">'
      : esc(x)).join('');
  }

  async function gerarDocx(ata, urlModelo) {
    const resp = await fetch(urlModelo || 'modelo-ata.docx');
    if (!resp.ok) throw new Error('Não foi possível carregar o modelo da ata.');
    const zip = await JSZip.loadAsync(await resp.arrayBuffer());
    let xml = await zip.file('word/document.xml').async('string');
    const corpo = ata.paragrafos.map(paragrafo).join('');
    xml = xml.replace('<w:p><w:r><w:t>{{CORPO}}</w:t></w:r></w:p>', corpo)
      .replace('{{VM_NOME}}', assinatura(ata.assinatura.vm))
      .replace('{{SEC_NOME}}', assinatura(ata.assinatura.sec))
      .replace('{{SEC_FUNCAO}}', esc(ata.assinatura.funcao));
    zip.file('word/document.xml', xml);
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  function nomeArquivo(s) {
    return 'Ata Nr ' + String(s.numero || '').padStart(2, '0') + ' - ' + (s.data ? Extenso.dataArquivo(s.data) : 'sem data') + '.docx';
  }

  window.Word = { gerarDocx, nomeArquivo };
})();
