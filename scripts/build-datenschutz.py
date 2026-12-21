"""Builds src/content/datenschutz.html from Julija's policy (christmascards.zip), corrected to what the
site actually does. Yellow <mark> spots are facts only Pranav can confirm. Run: python3 scripts/build-datenschutz.py <her.html>"""
import re, sys

src = open(sys.argv[1], encoding="utf-8").read()
body = src[src.index("<h1>Datenschutzerklärung</h1>"):]
body = re.sub(r"</body>.*$", "", body, flags=re.S).strip()

def section(h, title):
    """Return (start, end) of the block that starts at heading <h>title</h> up to the next heading of same or higher level."""
    m = re.search(rf"<{h}[^>]*>\s*{re.escape(title)}\s*</{h}>", body)
    assert m, title
    lvl = int(h[1])
    nxt = re.compile(rf"<h[1-{lvl}][ >]")
    n = nxt.search(body, m.end())
    return m.start(), (n.start() if n else len(body))

def drop(h, title):
    global body
    a, b = section(h, title); body = body[:a] + body[b:]

def replace(h, title, new):
    global body
    a, b = section(h, title); body = body[:a] + new + body[b:]

def mark(t): return f"<mark>{t}</mark>"
def P(t): return f"<p>{t}</p>\n"

# --- section 1: no analytics on this site
replace("h3", "Analyse-Tools und Tools von Drittanbietern",
  "<h3>Analyse-Tools und Tools von Drittanbietern</h3>\n" +
  P("Auf dieser Website setzen wir keine Analyse- oder Tracking-Dienste und keine Werbe- oder Marketing-Cookies ein. Zum Schutz unserer Formulare vor automatisierten Zugriffen nutzen wir Cloudflare Turnstile (siehe Abschnitt 5)."))
body = body.replace(" oder nach Ihrer Einwilligung beim Besuch", " beim Besuch")
body = re.sub(r"\s*Andere Daten können mit Ihrer Einwilligung zur Analyse Ihres Nutzerverhaltens verwendet werden\.", "", body)
body = body.replace("Beim Besuch dieser Website kann Ihr Surf-Verhalten", "Beim Besuch dieser Website kann Ihr Surf-Verhalten")

# --- section 2: Vercel only (we are not behind Cloudflare's CDN)
drop("h3", "Cloudflare")
body = body.replace("2. Hosting und Content Delivery", "2. Hosting")

# --- section 4
replace("h3", "Cookies",
  "<h3>Cookies</h3>\n" +
  P("Diese Website verwendet keine Cookies zu Analyse- oder Werbezwecken. Technisch notwendige Speicherungen, etwa zur Absicherung unserer Formulare gegen automatisierte Zugriffe (Cloudflare Turnstile) oder um zu merken, dass Sie einen Sprachhinweis geschlossen haben, erfolgen auf Grundlage von § 25 Abs. 2 Nr. 2 TDDDG und Art. 6 Abs. 1 lit. f DSGVO. Eine Einwilligung ist dafür nicht erforderlich.") +
  P("Sie können Ihren Browser so einstellen, dass Cookies abgelehnt oder beim Schließen des Browsers gelöscht werden. Dann können einzelne Funktionen eingeschränkt sein.") +
  P("Für den Mitgliederbereich unter care.purrfectlove.org gilt die dort abrufbare Datenschutzerklärung."))
drop("h3", "Einwilligung über unser Cookie-Banner")
body = body.replace("(z. B. Google Analytics)", "")

adoption = ("<h3>Adoptionsanträge</h3>\n" +
  P("Wenn Sie sich für die Adoption einer Katze bewerben, verarbeiten wir die Angaben aus dem Antragsformular: Name, E-Mail-Adresse, Telefonnummer, Alter (bei Minderjährigen die Bestätigung der Zustimmung der Eltern), Anschrift, Wohnsituation, vorhandene Haustiere sowie Ihre Angaben zu Motivation und Erfahrung mit Katzen. Wir nutzen diese Daten, um Ihre Bewerbung zu prüfen, mit Ihnen Kontakt aufzunehmen und die Adoption abzuwickeln. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (vorvertragliche Maßnahmen auf Ihre Anfrage).") +
  P("Die Anträge speichern wir im Redaktionssystem Sanity; Benachrichtigungen und Bestätigungen versenden wir über Resend (siehe Abschnitt 5). Zum Schutz vor automatisierten Anfragen setzen wir Cloudflare Turnstile ein. Wir bewahren die Daten auf für " + "12 Monate (bei abgelehnten oder nicht abgeschlossenen Anträgen) bzw. für die Dauer der Adoption zuzüglich drei Jahren (bei erfolgten Adoptionen)" + "."))

foster = ("<h3>Anmeldung als Pflegestelle</h3>\n" +
  P("Wenn Sie Ihr Interesse an einer Pflegestelle anmelden, verarbeiten wir Name, E-Mail-Adresse, Telefonnummer, Wohnort, die Anzahl der Katzen und Hunde in Ihrem Haushalt sowie Ihre Antwort auf die Frage, warum Sie Pflegestelle werden möchten. Ihre E-Mail-Adresse bestätigen Sie vor dem Absenden mit einem Code, den wir Ihnen per E-Mail senden. Wir nutzen die Daten, um mit Ihnen Kontakt aufzunehmen und ein Gespräch zu vereinbaren. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.") +
  P("Gespeichert werden die Angaben in Sanity; die E-Mails versenden wir über Resend (siehe Abschnitt 5). Wir löschen die Daten, wenn die Anmeldung erledigt ist oder die Pflegestelle nicht mehr aktuell ist, spätestens nach 12 Monaten."))

newsletter = ("<h3>Newsletter</h3>\n" +
  P("Wenn Sie unseren Newsletter abonnieren, speichern wir Ihre E-Mail-Adresse, die gewählte Sprache und den Zeitpunkt der Anmeldung. Wir nutzen sie ausschließlich, um Ihnen den Newsletter zuzusenden. Rechtsgrundlage ist Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). In jedem Newsletter finden Sie einen Link zum Abbestellen; Ihre Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen. Die Adressen speichern wir in Sanity, den Versand übernimmt Resend (siehe Abschnitt 5).") )

cards = ("<h3>Weihnachtskarten-Aktion</h3>\n" +
  P("Über unsere Website können Sie nach einer Spende eine persönliche Weihnachtskarte an eine andere Person senden. Dafür verarbeiten wir folgende Angaben:") +
  "<ul>\n<li>von Ihnen: Name, E-Mail-Adresse, Spendenbetrag, gewähltes Kartenmotiv und Ihre Nachricht</li>\n<li>von der beschenkten Person: Name und E-Mail-Adresse, die Sie uns angeben</li>\n</ul>\n" +
  P("Wir bestätigen Ihre E-Mail-Adresse zuerst mit einem Code. Danach prüfen wir die Karte und den Eingang Ihrer Spende. Erst wenn die Spende bei uns eingegangen ist, senden wir die Karte von einer No-Reply-Adresse an die beschenkte Person. Die E-Mail nennt Ihren Namen und enthält Ihre Nachricht. Wir verwenden die Angaben der beschenkten Person ausschließlich für diese eine E-Mail und senden ihr keine weiteren Nachrichten. Mit Ihrer Eingabe versichern Sie, dass die beschenkte Person sich über die Karte freuen wird.") +
  P("Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (Ausführung Ihres Auftrags) sowie Art. 6 Abs. 1 lit. f DSGVO (Zustellung der Karte an die von Ihnen benannte Person); für die Aufbewahrung der Spendenunterlagen zusätzlich Art. 6 Abs. 1 lit. c DSGVO. Die Angaben speichern wir in einer Datenbank bei Supabase und versenden die E-Mails über Resend (siehe Abschnitt 5). Die E-Mail-Adresse der beschenkten Person löschen wir, sobald die Karte versendet ist. Ihre übrigen Angaben bewahren wir nur so lange auf, wie es für die Spendenunterlagen gesetzlich erforderlich ist."))

# order inside section 4: Kontaktformular, Anfrage per E-Mail, Adoption, Pflegestelle, Newsletter, Spenden, Karten, Postwerbung
a, _ = section("h3", "Spenden und Zuwendungsbestätigungen")
body = body[:a] + adoption + foster + body[a:]
replace("h3", "Weihnachtskarten-Aktion", cards)
body = body.replace("z. B. bei der Weihnachtskarten-Aktion, ", "")

# --- sections 5 and 6: replace Google Fonts / Analytics with the services we really use
a, _ = section("h2", "5. Plugins und Tools")
body = body[:a].rstrip() + "\n"
services = ("<h2>5. Eingesetzte Dienstleister</h2>\n" +
  P("Wir setzen die folgenden Dienstleister ein. Mit den Anbietern besteht jeweils ein Vertrag über Auftragsverarbeitung " + mark("[bitte bestätigen: AVV bei jedem Anbieter abgeschlossen bzw. akzeptiert]") + ". Soweit Anbieter ihren Sitz in den USA haben, stützt sich die Übermittlung auf das EU-US Data Privacy Framework oder auf Standardvertragsklauseln der EU-Kommission.") +
  "<h3>Cloudflare Turnstile</h3>\n" +
  P("Zum Schutz unserer Formulare vor automatisierten Zugriffen (Spam) nutzen wir Cloudflare Turnstile der Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA. Beim Laden und Absenden eines Formulars übermittelt Ihr Browser technische Daten (u. a. IP-Adresse, Browserinformationen) an Cloudflare, damit geprüft werden kann, ob die Anfrage von einem Menschen stammt. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO; unser berechtigtes Interesse ist der Schutz unseres Angebots vor Missbrauch.") +
  "<h3>Sanity</h3>\n" +
  P("Inhalte der Website und die Angaben aus Anträgen und Anmeldungen speichern wir im Redaktionssystem Sanity der Sanity AS, " + mark("[Anschrift, Norwegen]") + ". Die Daten liegen " + mark("[Region des Sanity-Projekts bitte prüfen: EU oder USA]") + ".") +
  "<h3>Supabase</h3>\n" +
  P("Die Angaben zur Weihnachtskarten-Aktion speichern wir in einer Datenbank von Supabase " + mark("[Firma und Anschrift]") + ". Die Daten liegen " + mark("[Region des Supabase-Projekts bitte prüfen]") + ".") +
  "<h3>Resend</h3>\n" +
  P("E-Mails, etwa Bestätigungscodes, Bestätigungen und Weihnachtskarten, versenden wir über den Dienst Resend " + mark("[Firma, Anschrift, Sitzland]") + "."))
body += services

# --- Empfänger: name them
body = body.replace("Beim Einsatz von Auftragsverarbeitern geben wir personenbezogene Daten nur auf Grundlage", "Auftragsverarbeiter sind in Abschnitt 5 genannt. Beim Einsatz von Auftragsverarbeitern geben wir personenbezogene Daten nur auf Grundlage")

open("src/content/datenschutz.html", "w", encoding="utf-8").write(body + "\n")
left = re.findall(r"<mark>(.*?)</mark>", body)
print("written; open spots for Pranav:"); [print(" -", m) for m in left]
bad = [w for w in ["Google Analytics", "Tag Manager", "Google Fonts", "Cookie-Banner", "Cookie-Einstellungen", "Cloudflare, Inc." ] if w in body]
print("leftover words:", bad)
