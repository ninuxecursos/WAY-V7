import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal/LegalPage";

export const Route = createFileRoute("/termos")({
  head: () => ({
    meta: [
      { title: "Termos de Uso — Way Home" },
      { name: "description", content: "Termos e condições de uso dos serviços e site da Way Home." },
      { property: "og:title", content: "Termos de Uso — Way Home" },
      { property: "og:description", content: "Termos e condições de uso dos serviços e site da Way Home." },
      { property: "og:url", content: "/termos" },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "/termos" }],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage
      title="Termos de Uso"
      updatedAt="12 de maio de 2026"
      intro={
        <p>
          Ao acessar o site e contratar pacotes da Way Home, você concorda com estes
          Termos. Leia com atenção. Em caso de dúvida, fale conosco antes de finalizar
          a compra.
        </p>
      }
      sections={[
        {
          id: "aceite",
          title: "1. Aceite",
          body: <p>O cadastro, a navegação ou a compra implicam aceitação integral destes Termos e da Política de Privacidade.</p>,
        },
        {
          id: "cadastro",
          title: "2. Cadastro",
          body: (
            <p>
              Você se compromete a fornecer informações verdadeiras, completas e atualizadas. É
              responsável pela guarda das credenciais de acesso e por todas as ações realizadas
              em sua conta.
            </p>
          ),
        },
        {
          id: "compra",
          title: "3. Compra de pacotes",
          body: (
            <>
              <p>
                Os pacotes incluem hospedagem, transporte e serviços descritos na página de cada
                produto. A reserva é confirmada após a aprovação do pagamento.
              </p>
              <p>
                Os preços são em Reais (BRL) e podem ser ajustados sem aviso prévio até a confirmação
                da compra.
              </p>
            </>
          ),
        },
        {
          id: "cancelamento",
          title: "4. Cancelamento e reembolso",
          body: (
            <>
              <p>
                Aplicamos o direito de arrependimento (CDC, art. 49) em até 7 dias da compra,
                desde que faltem mais de 30 dias para o evento.
              </p>
              <p>
                Após esse prazo, cancelamentos seguem a política específica do pacote (escalonamento
                conforme proximidade do evento), informada no checkout. Reembolsos são feitos pelo
                mesmo meio de pagamento, em até 30 dias.
              </p>
            </>
          ),
        },
        {
          id: "responsabilidades",
          title: "5. Responsabilidades",
          body: (
            <>
              <p><strong>Way Home:</strong> garantir os serviços contratados, suporte 24h durante o evento e tratamento adequado dos dados.</p>
              <p>
                <strong>Cliente:</strong> respeitar regras de convivência e segurança no alojamento,
                horários de transfer, leis locais e diretrizes do festival. Comportamentos que coloquem
                em risco hóspedes, equipe ou patrimônio podem ensejar desligamento sem reembolso.
              </p>
            </>
          ),
        },
        {
          id: "propriedade",
          title: "6. Propriedade intelectual",
          body: (
            <p>
              Marca, logotipo (Rosa dos Ventos), tipografia, textos e identidade visual são de
              titularidade da Way Home. Uso não autorizado é proibido.
            </p>
          ),
        },
        {
          id: "lei",
          title: "7. Lei aplicável e foro",
          body: <p>Estes Termos são regidos pelas leis brasileiras. Foro: comarca da sede da Way Home, salvo disposição legal em contrário.</p>,
        },
      ]}
    />
  );
}