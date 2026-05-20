import { FileText, ScrollText, ShieldCheck, Sparkles } from "lucide-react";
import { ExperienceRules } from "./ExperienceRules";

export function TermsContent() {
  return (
    <article className="space-y-5">
      <section>
        <h3 className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wider text-foreground">
          <FileText className="h-4 w-4 text-brand" /> 1. Termos gerais do evento
        </h3>
        <p>
          Ao confirmar a reserva, você declara estar de acordo com as condições comerciais e
          operacionais da Way Home, hospedagem oficial credenciada ao Tomorrowland Brasil. A
          reserva é nominal, intransferível sem autorização prévia, e a confirmação está
          condicionada à aprovação integral do pagamento.
        </p>
        <p className="mt-2">
          As datas, horários, regras de check-in/check-out e políticas de cancelamento são as
          descritas nos Termos de Uso completos disponíveis em{" "}
          <a href="/termos" target="_blank" rel="noopener" className="text-brand underline">
            /termos
          </a>
          . Cancelamentos seguem prazos legais (CDC) e os critérios específicos do evento.
        </p>
      </section>

      <section>
        <h3 className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wider text-foreground">
          <ShieldCheck className="h-4 w-4 text-brand" /> 2. Local, segurança e conduta
        </h3>
        <p>
          O hóspede compromete-se a respeitar as normas internas de convivência, segurança,
          silêncio nos horários determinados, regras de uso das áreas comuns e instruções da
          equipe Way Home. Comportamentos que coloquem em risco a integridade de pessoas, do
          imóvel ou de terceiros podem resultar em desligamento da hospedagem sem reembolso.
        </p>
        <p className="mt-2">
          É obrigatório apresentar documento oficial com foto no check-in. Menores de 18 anos
          somente são aceitos acompanhados dos responsáveis legais e mediante documentação
          específica.
        </p>
      </section>

      <section>
        <h3 className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wider text-foreground">
          <FileText className="h-4 w-4 text-brand" /> 3. Privacidade e dados pessoais
        </h3>
        <p>
          Seus dados pessoais (nome, CPF, contato, cidade, sexo) são tratados exclusivamente
          para emissão da reserva, comunicação operacional, obrigações fiscais e prevenção a
          fraudes, conforme a LGPD (Lei 13.709/2018) e nossa{" "}
          <a href="/privacidade" target="_blank" rel="noopener" className="text-brand underline">
            Política de Privacidade
          </a>
          .
        </p>
      </section>

      <section>
        <h3 className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wider text-foreground">
          <ShieldCheck className="h-4 w-4 text-brand" /> 4. Direito de uso de imagem
        </h3>
        <p>
          Durante o evento poderão ser realizadas fotos e filmagens das áreas comuns. Ao
          autorizar o uso de imagem, você concede à Way Home o direito não-exclusivo de
          utilizar imagens em que apareça, sem fins lucrativos diretos, em materiais
          institucionais, redes sociais e divulgação do evento, sem ônus, por prazo
          indeterminado, conforme art. 20 do Código Civil. A autorização é opcional e pode
          ser revogada a qualquer momento por escrito.
        </p>
      </section>

      <section>
        <h3 className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wider text-foreground">
          <ScrollText className="h-4 w-4 text-brand" /> 5. Aceite eletrônico
        </h3>
        <p>
          Este aceite é registrado eletronicamente com data/hora e identificação do
          dispositivo, e tem validade jurídica conforme o MP 2.200-2/2001 e a Lei
          14.063/2020. Ao marcar as caixas abaixo e prosseguir, você confirma que leu,
          compreendeu e concorda integralmente com estes termos.
        </p>
      </section>

      <section>
        <h3 className="mb-2 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wider text-foreground">
          <Sparkles className="h-4 w-4 text-brand" /> 6. Regras da experiência
        </h3>
        <ExperienceRules variant="compact" />
      </section>

      <p className="pt-2 text-center text-[11px] uppercase tracking-wider text-muted-foreground/70">
        — Fim dos termos —
      </p>
    </article>
  );
}