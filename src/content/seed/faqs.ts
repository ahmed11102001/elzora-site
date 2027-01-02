import { L, type FaqInput } from "../schema";

// Deliberately cautious placeholder answers. They need a legal and factual review before publishing.
const baseFaqs: FaqInput[] = [
  {
    id: "how-it-works",
    category: "service",
    question: L("How does it work?", "Wie funktioniert das?"),
    answer: L(
      "Send us your request. We compare travel companies and send you one offer. If you accept it, the travel company makes your booking.",
      "Sie senden uns Ihre Anfrage. Wir vergleichen Reiseanbieter und senden Ihnen ein Angebot. Wenn Sie es annehmen, nimmt der Reiseanbieter Ihre Buchung vor.",
    ),
    status: "review",
  },
  {
    id: "is-it-free",
    category: "service",
    question: L("Is your service really free?", "Ist Ihr Service wirklich kostenlos?"),
    answer: L(
      "Yes. You pay us nothing for your offer or for our help. We work with trusted travel providers and receive a commission from them when a trip is booked. Your offer always states the full price before you commit to anything.",
      "Ja. Für Ihr Angebot und unsere Hilfe zahlen Sie uns nichts. Wir arbeiten mit vertrauenswürdigen Reiseanbietern zusammen und erhalten von ihnen eine Provision, wenn eine Reise gebucht wird. Ihr Angebot nennt immer den vollständigen Preis, bevor Sie sich zu etwas verpflichten.",
    ),
    status: "review",
  },
  {
    id: "why-no-company-names",
    category: "service",
    question: L(
      "Why don’t I see the names of the companies?",
      "Warum sehe ich die Namen der Anbieter nicht?",
    ),
    answer: L(
      "So you don’t have to compare them yourself. Your offer names the company before you accept anything.",
      "Damit Sie nicht selbst vergleichen müssen. Ihr Angebot nennt den Anbieter, bevor Sie irgendetwas zusagen.",
    ),
    status: "review",
  },
  {
    id: "same-price",
    category: "service",
    question: L("Is it more expensive to book through you?", "Ist die Buchung über Sie teurer?"),
    answer: L(
      "No. You pay the same price as the company’s own price. Our commission comes from the company.",
      "Nein. Sie zahlen denselben Preis wie direkt beim Anbieter. Unsere Provision erhalten wir vom Anbieter.",
    ),
    status: "review",
  },
  {
    id: "who-do-i-pay",
    category: "service",
    question: L(
      "Who books my trip, and whom do I pay?",
      "Wer bucht meine Reise, und an wen zahle ich?",
    ),
    answer: L(
      "The travel company named in your offer makes the booking, and you pay that company, not us.",
      "Der in Ihrem Angebot genannte Reiseanbieter bucht Ihre Reise, und Sie zahlen an ihn, nicht an uns.",
    ),
    status: "review",
  },
  {
    id: "starting-from",
    category: "service",
    question: L("What does “starting from” mean?", "Was bedeutet „ab“ beim Preis?"),
    answer: L(
      "It is the starting price of a trip, not the final price. Your final price depends on your dates, group size and choices. You see it in your offer before you commit.",
      "Es ist der Startpreis einer Reise, nicht der Endpreis. Ihr endgültiger Preis hängt von Reisedaten, Gruppengröße und Ihren Wünschen ab. Sie sehen ihn in Ihrem Angebot, bevor Sie sich verpflichten.",
    ),
    status: "review",
  },
  {
    id: "verified-trips",
    category: "service",
    question: L("What makes a trip “verified”?", "Was bedeutet „geprüfte“ Reise?"),
    answer: L(
      "A trip appears here only after we have checked the provider and the program. Your offer lists exactly what is included, so you can see what you are getting.",
      "Eine Reise erscheint hier erst, nachdem wir Anbieter und Programm geprüft haben. Ihr Angebot führt genau auf, was enthalten ist, damit Sie sehen, was Sie bekommen.",
    ),
    status: "review",
  },
  {
    id: "dont-like-offer",
    category: "service",
    question: L("What if I don’t like my offer?", "Was, wenn mir mein Angebot nicht gefällt?"),
    answer: L(
      "Then you simply do not book. Your offer is free and without obligation. Tell us what you would change and we will adjust it.",
      "Dann buchen Sie einfach nicht. Ihr Angebot ist kostenlos und unverbindlich. Sagen Sie uns, was Sie ändern möchten, und wir passen es an.",
    ),
    status: "review",
  },
  {
    id: "is-egypt-safe",
    category: "safety",
    question: L("Is Egypt safe for tourists?", "Ist Ägypten für Touristen sicher?"),
    answer: L(
      "Egypt welcomes millions of visitors every year and the main tourist areas are well established. Conditions can change, so check your own government’s current travel advice before you book and again before you travel. Ask us about your route and we will share what we know.",
      "Jedes Jahr besuchen Millionen von Gästen Ägypten, und die wichtigsten Touristenregionen sind gut etabliert. Die Lage kann sich ändern: Prüfen Sie daher vor der Buchung und noch einmal vor der Abreise die aktuellen Reisehinweise Ihres Landes. Fragen Sie uns nach Ihrer Route, wir teilen gern, was wir wissen.",
    ),
    status: "review",
  },
  {
    id: "visa",
    category: "visa",
    question: L("Do I need a visa?", "Brauche ich ein Visum?"),
    answer: L(
      "Most European travelers need a visa to enter Egypt. Depending on your nationality it can be bought on arrival or online as an e-visa. Rules and fees change, so please confirm with the official Egyptian sources or your embassy before you travel.",
      "Die meisten europäischen Reisenden benötigen für die Einreise nach Ägypten ein Visum. Je nach Staatsangehörigkeit kann es bei der Ankunft oder online als E-Visum erworben werden. Regeln und Gebühren ändern sich, bitte prüfen Sie sie vor der Reise bei den offiziellen ägyptischen Stellen oder Ihrer Botschaft.",
    ),
    status: "review",
  },
  {
    id: "best-time",
    category: "timing",
    question: L("When is the best time to visit?", "Wann ist die beste Reisezeit?"),
    answer: L(
      "October to April is the most comfortable time for the pyramids and the Nile valley. Summers are very hot in Luxor and Aswan. The Red Sea is warm all year. Tell us when you can travel and we will suggest the best route for that season.",
      "Von Oktober bis April ist es an den Pyramiden und im Niltal am angenehmsten. Die Sommer sind in Luxor und Assuan sehr heiß. Das Rote Meer ist das ganze Jahr über warm. Sagen Sie uns, wann Sie reisen können, und wir schlagen die beste Route für diese Jahreszeit vor.",
    ),
    status: "review",
  },
  {
    id: "payments",
    category: "payments",
    question: L("How and when do I pay?", "Wie und wann bezahle ich?"),
    answer: L(
      "Every offer states what is included, the price and when payment is due before you commit to anything. Payment methods are confirmed together with the offer.",
      "Jedes Angebot nennt vorab, was enthalten ist, den Preis und wann die Zahlung fällig ist, bevor Sie sich zu etwas verpflichten. Die Zahlungsmethoden werden gemeinsam mit dem Angebot bestätigt.",
    ),
    status: "review",
  },
  {
    id: "cancellation",
    category: "cancellation",
    question: L("What if I need to cancel?", "Was, wenn ich stornieren muss?"),
    answer: L(
      "Cancellation terms depend on the program and are written into each offer. Read them before you confirm, and ask us if anything is unclear.",
      "Die Stornobedingungen hängen vom Programm ab und sind in jedem Angebot festgehalten. Lesen Sie sie, bevor Sie zusagen, und fragen Sie uns, wenn etwas unklar ist.",
    ),
    status: "review",
  },
  {
    id: "tipping",
    category: "practical",
    question: L("Do I need to tip?", "Muss ich Trinkgeld geben?"),
    answer: L(
      "Tipping is customary in Egypt for guides, drivers and service staff. Your guide can suggest sensible amounts for your trip.",
      "In Ägypten ist Trinkgeld für Guides, Fahrer und Servicepersonal üblich. Ihr Guide kann Ihnen sinnvolle Beträge für Ihre Reise nennen.",
    ),
    status: "review",
  },
];

const es: Record<string, { question: string; answer: string }> = {
  "how-it-works": {
    question: "¿Cómo funciona?",
    answer:
      "Nos envías tu solicitud. Comparamos empresas de viajes y te enviamos una propuesta. Si la aceptas, la empresa de viajes hace tu reserva.",
  },
  "is-it-free": {
    question: "¿El servicio es realmente gratuito?",
    answer:
      "Sí. No pagas nada por recibir una propuesta ni por nuestra ayuda. Colaboramos con proveedores de viajes de confianza y ellos nos pagan una comisión cuando se reserva un viaje. La propuesta siempre muestra el precio total antes de que te comprometas.",
  },
  "why-no-company-names": {
    question: "¿Por qué no veo los nombres de las empresas?",
    answer:
      "Para que no tengas que compararlas tú. La propuesta indica el nombre de la empresa antes de que aceptes nada.",
  },
  "same-price": {
    question: "¿Es más caro reservar con nosotros?",
    answer:
      "No. Pagas el mismo precio que directamente con la empresa. Nuestra comisión la paga la empresa.",
  },
  "who-do-i-pay": {
    question: "¿Quién hace la reserva y a quién pago?",
    answer:
      "La empresa de viajes indicada en tu propuesta hace la reserva, y le pagas a ella, no a nosotros.",
  },
  "starting-from": {
    question: "¿Qué significa «desde» en el precio?",
    answer:
      "Es el precio inicial del viaje, no el precio final. El precio definitivo depende de las fechas, el tamaño del grupo y tus preferencias. Lo verás en la propuesta antes de comprometerte.",
  },
  "verified-trips": {
    question: "¿Qué significa que un viaje esté verificado?",
    answer:
      "Un viaje aparece aquí solo después de comprobar el proveedor y el programa. La propuesta detalla exactamente qué incluye para que sepas qué recibirás.",
  },
  "dont-like-offer": {
    question: "¿Qué pasa si no me gusta la propuesta?",
    answer:
      "Simplemente no tienes que reservar. La propuesta es gratuita y no implica ningún compromiso. Cuéntanos qué cambiarías y la ajustaremos.",
  },
  "is-egypt-safe": {
    question: "¿Egipto es seguro para los turistas?",
    answer:
      "Egipto recibe a millones de visitantes cada año y sus principales zonas turísticas están bien preparadas. La situación puede cambiar: consulta las recomendaciones de viaje vigentes de tu gobierno antes de reservar y de nuevo antes de viajar. Pregúntanos por tu ruta y compartiremos la información que tenemos.",
  },
  visa: {
    question: "¿Necesito visado?",
    answer:
      "La mayoría de los viajeros europeos necesitan visado para entrar en Egipto. Según tu nacionalidad, puedes obtenerlo al llegar o solicitarlo por internet como visado electrónico. Las normas y las tasas cambian; confírmalas con fuentes oficiales egipcias o con tu embajada antes de viajar.",
  },
  "best-time": {
    question: "¿Cuál es la mejor época para viajar?",
    answer:
      "De octubre a abril suele ser la época más agradable para visitar las pirámides y el valle del Nilo. En verano hace mucho calor en Luxor y Asuán. El mar Rojo es cálido todo el año. Dinos cuándo puedes viajar y te sugeriremos una ruta adecuada para esa temporada.",
  },
  payments: {
    question: "¿Cómo y cuándo se paga?",
    answer:
      "Antes de que te comprometas, cada propuesta indica qué incluye, el precio y cuándo vence el pago. Los métodos de pago se confirman junto con la propuesta.",
  },
  cancellation: {
    question: "¿Qué pasa si tengo que cancelar?",
    answer:
      "Las condiciones de cancelación dependen del programa y aparecen en cada propuesta. Léelas antes de confirmar y consúltanos si algo no está claro.",
  },
  tipping: {
    question: "¿Tengo que dar propina?",
    answer:
      "En Egipto es habitual dar propina a guías, conductores y personal de servicio. Tu guía puede recomendarte cantidades razonables para el viaje.",
  },
};

export const faqs: FaqInput[] = baseFaqs.map((faq) => ({
  ...faq,
  question: { ...faq.question, es: es[faq.id]?.question },
  answer: { ...faq.answer, es: es[faq.id]?.answer },
}));
