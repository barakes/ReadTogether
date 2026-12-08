package io.github.barakes.readtogether;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.sql.DataSource;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import io.github.barakes.readtogether.accounts.AuthTokenRepository;
import io.github.barakes.readtogether.accounts.ParentRepository;
import io.github.barakes.readtogether.children.ChildRepository;
import io.github.barakes.readtogether.practice.AnswerRepository;
import io.github.barakes.readtogether.practice.PracticeRepository;

/** The whole API through real HTTP requests, against a real (temporary) PostgreSQL. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class ApiTest {

    private static final AtomicInteger NEXT = new AtomicInteger(1);
    private static final Pattern TOKEN = Pattern.compile("\"token\":\"([^\"]+)\"");
    private static final Pattern ID = Pattern.compile("\"id\":(\\d+)");

    @Autowired
    private WebApplicationContext context;
    @Autowired
    private ParentRepository parents;
    @Autowired
    private AuthTokenRepository tokens;
    @Autowired
    private ChildRepository children;
    @Autowired
    private PracticeRepository practices;
    @Autowired
    private AnswerRepository answers;
    @Autowired
    private DataSource dataSource;

    private MockMvc mvc;
    private String address;

    @BeforeEach
    void setUp() {
        parents.deleteAll(); // and, through the database, everything under them
        // UTF-8, so Hebrew nicknames come back as they went in.
        mvc = MockMvcBuilders.webAppContextSetup(context).defaultResponseCharacterEncoding(StandardCharsets.UTF_8).build();
        // Each test from its own address, so the limits of one test don't reach the next.
        address = "203.0.113." + NEXT.getAndIncrement();
    }

    // --- helpers ---

    private MockHttpServletRequestBuilder from(MockHttpServletRequestBuilder request) {
        return request.header("CF-Connecting-IP", address);
    }

    private MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return from(request).contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private MockHttpServletRequestBuilder as(String token, MockHttpServletRequestBuilder request) {
        return from(request).header("Authorization", "Bearer " + token);
    }

    private static String credentials(String email, String password) {
        return "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}";
    }

    private static String find(Pattern pattern, String body) {
        Matcher m = pattern.matcher(body);
        assertTrue(m.find(), "not in: " + body);
        return m.group(1);
    }

    private String signUp(String email) throws Exception {
        String body = mvc.perform(json(post("/api/parents"), credentials(email, "a-good-password")))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return find(TOKEN, body);
    }

    private String addChild(String token, String nickname) throws Exception {
        String body = mvc.perform(json(as(token, post("/api/children")), "{\"nickname\":\"" + nickname + "\",\"theme\":\"sport\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return find(ID, body);
    }

    private void practise(String token, String childId, String world, String answersJson) throws Exception {
        mvc.perform(json(as(token, post("/api/children/" + childId + "/practices")),
                        "{\"world\":\"" + world + "\",\"answers\":" + answersJson + "}"))
                .andExpect(status().isNoContent());
    }

    private void setLevel(String token, String childId, String world, int level) throws Exception {
        mvc.perform(json(as(token, put("/api/children/" + childId + "/levels/" + world)), "{\"level\":" + level + "}"))
                .andExpect(status().isNoContent());
    }

    private long levelsKept() {
        return JdbcClient.create(dataSource).sql("SELECT count(*) FROM child_levels").query(Long.class).single();
    }

    // --- accounts ---

    @Test
    void signUpSignsIn() throws Exception {
        String token = signUp("Dana@Example.com ");
        mvc.perform(as(token, get("/api/me")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("dana@example.com"));
    }

    @Test
    void withoutAValidTokenThereIsNoWayIn() throws Exception {
        mvc.perform(from(get("/api/me"))).andExpect(status().isUnauthorized());
        mvc.perform(as("not-a-real-token", get("/api/me"))).andExpect(status().isUnauthorized());
        mvc.perform(from(get("/api/children")).header("Authorization", "Basic abc")).andExpect(status().isUnauthorized());
    }

    @Test
    void onlyTheHashOfATokenIsKept() throws Exception {
        String token = signUp("dana@example.com");
        assertEquals(1, tokens.count());
        assertTrue(tokens.existsById(sha256(token)));
        assertTrue(tokens.findById(token).isEmpty());
    }

    private static String sha256(String text) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8)));
    }

    @Test
    void signInRightAndWrong() throws Exception {
        signUp("dana@example.com");
        String body = mvc.perform(json(post("/api/sessions"), credentials("DANA@example.com", "a-good-password")))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        mvc.perform(as(find(TOKEN, body), get("/api/me"))).andExpect(status().isOk());

        // A wrong password and an email with no account get the very same answer.
        String wrongPassword = mvc.perform(json(post("/api/sessions"), credentials("dana@example.com", "not-the-password")))
                .andExpect(status().isUnauthorized()).andReturn().getResponse().getContentAsString();
        String noAccount = mvc.perform(json(post("/api/sessions"), credentials("nobody@example.com", "a-good-password")))
                .andExpect(status().isUnauthorized()).andReturn().getResponse().getContentAsString();
        assertEquals(wrongPassword, noAccount);
    }

    @Test
    void oneAccountPerEmail() throws Exception {
        signUp("dana@example.com");
        mvc.perform(json(post("/api/parents"), credentials("Dana@Example.com", "another-password")))
                .andExpect(status().isConflict());
    }

    @Test
    void emailsAndPasswordsThatAreRefused() throws Exception {
        mvc.perform(json(post("/api/parents"), credentials("not-an-email", "a-good-password"))).andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/parents"), credentials("dana@example.com", "short"))).andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/parents"), credentials("dana@example.com", "x".repeat(73)))).andExpect(status().isBadRequest());
        assertEquals(0, parents.count());
    }

    @Test
    void signingOutEndsTheToken() throws Exception {
        String token = signUp("dana@example.com");
        mvc.perform(as(token, delete("/api/sessions"))).andExpect(status().isNoContent());
        mvc.perform(as(token, get("/api/me"))).andExpect(status().isUnauthorized());
    }

    @Test
    void tooManyWrongSignInsAreStopped() throws Exception {
        signUp("dana@example.com");
        for (int i = 0; i < 10; i++) {
            mvc.perform(json(post("/api/sessions"), credentials("dana@example.com", "wrong-" + i))).andExpect(status().isUnauthorized());
        }
        // Even the right password waits now.
        mvc.perform(json(post("/api/sessions"), credentials("dana@example.com", "a-good-password")))
                .andExpect(status().isTooManyRequests());
    }

    // --- children ---

    @Test
    void aParentSeesOnlyTheirOwnChildren() throws Exception {
        String dana = signUp("dana@example.com");
        String yossi = signUp("yossi@example.com");
        String danasChild = addChild(dana, "נועה");
        addChild(yossi, "איתי");

        mvc.perform(as(dana, get("/api/children")))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].nickname").value("נועה"))
                .andExpect(jsonPath("$[0].theme").value("sport"));

        // Another parent's child: the same 404 as a child that doesn't exist.
        mvc.perform(as(yossi, get("/api/children/" + danasChild + "/summary"))).andExpect(status().isNotFound());
        mvc.perform(as(yossi, delete("/api/children/" + danasChild))).andExpect(status().isNotFound());
        mvc.perform(json(as(yossi, post("/api/children/" + danasChild + "/practices")),
                "{\"world\":\"twins\",\"answers\":[{\"itemId\":\"dag\",\"skill\":\"pair:dalet-resh\",\"tries\":1}]}"))
                .andExpect(status().isNotFound());
        assertEquals(2, children.count());
    }

    @Test
    void childrenThatAreRefused() throws Exception {
        String token = signUp("dana@example.com");
        mvc.perform(json(as(token, post("/api/children")), "{\"nickname\":\" \",\"theme\":\"sport\"}")).andExpect(status().isBadRequest());
        mvc.perform(json(as(token, post("/api/children")), "{\"nickname\":\"" + "א".repeat(21) + "\",\"theme\":\"sport\"}")).andExpect(status().isBadRequest());
        mvc.perform(json(as(token, post("/api/children")), "{\"nickname\":\"נועה\",\"theme\":\"sea\"}")).andExpect(status().isBadRequest());
        for (int i = 0; i < 6; i++) {
            addChild(token, "ילד" + i);
        }
        mvc.perform(json(as(token, post("/api/children")), "{\"nickname\":\"שביעי\",\"theme\":\"space\"}")).andExpect(status().isBadRequest());
    }

    // --- practices ---

    @Test
    void theWeekInShort() throws Exception {
        String token = signUp("dana@example.com");
        String child = addChild(token, "נועה");
        practise(token, child, "twins", """
                [{"itemId":"dag","skill":"pair:dalet-resh","tries":2},
                 {"itemId":"regel","skill":"pair:dalet-resh","tries":1},
                 {"itemId":"har","skill":"pair:he-het","tries":1}]""");
        practise(token, child, "twins", """
                [{"itemId":"dov","skill":"pair:dalet-resh","tries":3},
                 {"itemId":"hatul","skill":"pair:he-het","tries":1},
                 {"itemId":"halav","skill":"pair:he-het","tries":1}]""");
        practise(token, child, "listen", "[{\"itemId\":\"ma\",\"skill\":\"vowel:kamatz\",\"tries\":1}]");

        mvc.perform(as(token, get("/api/children/" + child + "/summary")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.practices.twins").value(2))
                .andExpect(jsonPath("$.practices.listen").value(1))
                .andExpect(jsonPath("$.practices.blend").value(0))
                .andExpect(jsonPath("$.practices.read").value(0))
                .andExpect(jsonPath("$.practices.story").value(0))
                .andExpect(jsonPath("$.practices.write").value(0))
                .andExpect(jsonPath("$.practices.spell").value(0))
                .andExpect(jsonPath("$.practices.order").value(0))
                .andExpect(jsonPath("$.practices.match").value(0))
                .andExpect(jsonPath("$.skills[0].skill").value("pair:dalet-resh"))
                .andExpect(jsonPath("$.skills[0].asked").value(3))
                .andExpect(jsonPath("$.skills[0].firstTry").value(1))
                // ד/ר: 1 of 3 right first time is hard; ה/ח: 3 of 3 isn't; קמץ was asked only once.
                .andExpect(jsonPath("$.stillHard.length()").value(1))
                .andExpect(jsonPath("$.stillHard[0]").value("pair:dalet-resh"));
    }

    @Test
    void thePlanLeansOnWhatIsHard() throws Exception {
        String token = signUp("dana@example.com");
        String child = addChild(token, "נועה");
        practise(token, child, "twins", """
                [{"itemId":"dag","skill":"pair:dalet-resh","tries":3},
                 {"itemId":"regel","skill":"pair:dalet-resh","tries":2},
                 {"itemId":"har","skill":"pair:he-het","tries":1},
                 {"itemId":"hatul","skill":"pair:he-het","tries":1}]""");
        // Another world's answers don't count in this world's plan.
        practise(token, child, "listen", "[{\"itemId\":\"ma\",\"skill\":\"vowel:kamatz\",\"tries\":3}]");

        mvc.perform(as(token, get("/api/children/" + child + "/plan").param("world", "twins")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.world").value("twins"))
                .andExpect(jsonPath("$.skills.length()").value(2))
                .andExpect(jsonPath("$.skills[0].skill").value("pair:dalet-resh"))
                .andExpect(jsonPath("$.skills[0].practiced").value(2))
                .andExpect(jsonPath("$.skills[1].skill").value("pair:he-het"));
        mvc.perform(as(token, get("/api/children/" + child + "/plan").param("world", "sea"))).andExpect(status().isBadRequest());
    }

    @Test
    void practicesThatAreRefused() throws Exception {
        String token = signUp("dana@example.com");
        String child = addChild(token, "נועה");
        String path = "/api/children/" + child + "/practices";
        String good = "{\"itemId\":\"dag\",\"skill\":\"pair:dalet-resh\",\"tries\":1}";
        for (String body : new String[] {
                "{\"world\":\"sea\",\"answers\":[" + good + "]}",
                "{\"world\":\"twins\",\"answers\":[]}",
                "{\"world\":\"twins\",\"answers\":[" + (good + ",").repeat(20) + good + "]}",
                "{\"world\":\"twins\",\"answers\":[{\"itemId\":\"dag\",\"skill\":\"pair:dalet-resh\",\"tries\":0}]}",
                "{\"world\":\"twins\",\"answers\":[{\"itemId\":\"DROP TABLE\",\"skill\":\"pair:dalet-resh\",\"tries\":1}]}",
                "{\"world\":\"twins\",\"answers\":[{\"itemId\":\"dag\",\"tries\":1}]}"}) {
            mvc.perform(json(as(token, post(path)), body)).andExpect(status().isBadRequest());
        }
        assertEquals(0, practices.count());
    }

    // --- what follows the child from device to device ---

    @Test
    void theAlbumAndTheLevelsFollowTheChild() throws Exception {
        String token = signUp("dana@example.com");
        String child = addChild(token, "נועה");
        // From an older page, without the friend; then from a new one, with it.
        practise(token, child, "listen", "[{\"itemId\":\"ma\",\"skill\":\"vowel:kamatz\",\"tries\":1}]");
        mvc.perform(json(as(token, post("/api/children/" + child + "/practices")),
                        "{\"world\":\"read\",\"theme\":\"space\",\"answers\":[{\"itemId\":\"dubi\",\"skill\":\"read:2\",\"tries\":1}]}"))
                .andExpect(status().isNoContent());
        setLevel(token, child, "twins", 2);
        setLevel(token, child, "twins", 3); // the latest one counts
        setLevel(token, child, "read", 2);

        mvc.perform(as(token, get("/api/children/" + child + "/progress")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.levels.twins").value(3))
                .andExpect(jsonPath("$.levels.read").value(2))
                .andExpect(jsonPath("$.levels.length()").value(2))
                // Oldest first, as the stickers were earned.
                .andExpect(jsonPath("$.album.length()").value(2))
                .andExpect(jsonPath("$.album[0].world").value("listen"))
                .andExpect(jsonPath("$.album[1].world").value("read"))
                .andExpect(jsonPath("$.album[1].theme").value("space"));
        assertEquals(2, levelsKept());
    }

    @Test
    void theWorldsTheParentHidFollowTheChild() throws Exception {
        String token = signUp("dana@example.com");
        String child = addChild(token, "נועה");
        String progress = "/api/children/" + child + "/progress";
        // Never chosen: nothing from the server, so a device's own choice still counts.
        mvc.perform(as(token, get(progress))).andExpect(jsonPath("$.hidden").isEmpty());

        mvc.perform(json(as(token, put("/api/children/" + child + "/hidden")), "{\"worlds\":[\"spell\",\"order\"]}"))
                .andExpect(status().isNoContent());
        mvc.perform(as(token, get(progress)))
                .andExpect(jsonPath("$.hidden.length()").value(2))
                .andExpect(jsonPath("$.hidden[0]").value("spell"))
                .andExpect(jsonPath("$.hidden[1]").value("order"));

        // All shown again: an empty list, not "never chosen".
        mvc.perform(json(as(token, put("/api/children/" + child + "/hidden")), "{\"worlds\":[]}"))
                .andExpect(status().isNoContent());
        mvc.perform(as(token, get(progress))).andExpect(jsonPath("$.hidden.length()").value(0));
    }

    @Test
    void hiddenWorldsThatAreRefused() throws Exception {
        String dana = signUp("dana@example.com");
        String yossi = signUp("yossi@example.com");
        String child = addChild(dana, "נועה");
        String path = "/api/children/" + child + "/hidden";
        String all = "[\"listen\",\"twins\",\"blend\",\"read\",\"story\",\"write\",\"spell\",\"order\",\"match\"]";
        for (String body : new String[] {"{\"worlds\":[\"sea\"]}", "{\"worlds\":" + all + "}",
                "{\"worlds\":[\"spell\",\"spell\"]}", "{}"}) {
            mvc.perform(json(as(dana, put(path)), body)).andExpect(status().isBadRequest());
        }
        mvc.perform(json(as(yossi, put(path)), "{\"worlds\":[\"spell\"]}")).andExpect(status().isNotFound());
    }

    @Test
    void levelsAndFriendsThatAreRefused() throws Exception {
        String dana = signUp("dana@example.com");
        String yossi = signUp("yossi@example.com");
        String child = addChild(dana, "נועה");
        String levels = "/api/children/" + child + "/levels/";
        for (String[] bad : new String[][] {{"sea", "{\"level\":2}"}, {"twins", "{\"level\":0}"},
                {"twins", "{\"level\":10}"}, {"twins", "{}"}}) {
            mvc.perform(json(as(dana, put(levels + bad[0])), bad[1])).andExpect(status().isBadRequest());
        }
        mvc.perform(json(as(dana, post("/api/children/" + child + "/practices")),
                        "{\"world\":\"read\",\"theme\":\"jungle\",\"answers\":[{\"itemId\":\"dubi\",\"skill\":\"read:2\",\"tries\":1}]}"))
                .andExpect(status().isBadRequest());

        // Another parent's child: the same 404 as one that doesn't exist.
        mvc.perform(json(as(yossi, put(levels + "twins")), "{\"level\":2}")).andExpect(status().isNotFound());
        mvc.perform(as(yossi, get("/api/children/" + child + "/progress"))).andExpect(status().isNotFound());
        assertEquals(0, levelsKept());
        assertEquals(0, practices.count());
    }

    // --- deleting ---

    @Test
    void deletingTheAccountDeletesEverythingUnderIt() throws Exception {
        String dana = signUp("dana@example.com");
        String yossi = signUp("yossi@example.com");
        String child = addChild(dana, "נועה");
        practise(dana, child, "blend", "[{\"itemId\":\"dubi\",\"skill\":\"blend:2\",\"tries\":1}]");
        String yossisChild = addChild(yossi, "איתי");
        practise(yossi, yossisChild, "blend", "[{\"itemId\":\"gamal\",\"skill\":\"blend:2\",\"tries\":2}]");

        mvc.perform(as(dana, delete("/api/me"))).andExpect(status().isNoContent());

        mvc.perform(as(dana, get("/api/me"))).andExpect(status().isUnauthorized());
        // Only the other parent's things are left.
        assertEquals(1, parents.count());
        assertEquals(1, tokens.count());
        assertEquals(1, children.count());
        assertEquals(1, practices.count());
        assertEquals(1, answers.count());
    }

    @Test
    void deletingAChildDeletesItsPractices() throws Exception {
        String token = signUp("dana@example.com");
        String child = addChild(token, "נועה");
        practise(token, child, "listen", "[{\"itemId\":\"ma\",\"skill\":\"vowel:kamatz\",\"tries\":1}]");
        setLevel(token, child, "listen", 2);
        mvc.perform(as(token, delete("/api/children/" + child))).andExpect(status().isNoContent());
        assertEquals(0, levelsKept());
        assertEquals(0, children.count());
        assertEquals(0, practices.count());
        assertEquals(0, answers.count());
    }

    // --- the page's address ---

    @Test
    void onlyThePageMayCallFromABrowser() throws Exception {
        mvc.perform(options("/api/children")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "GET")
                        .header("Access-Control-Request-Headers", "Authorization"))
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
        String evil = mvc.perform(options("/api/children")
                        .header("Origin", "https://evil.example")
                        .header("Access-Control-Request-Method", "GET"))
                .andReturn().getResponse().getHeader("Access-Control-Allow-Origin");
        assertNotEquals("https://evil.example", evil);
    }

    @Test
    void thePageMaySendALevel() throws Exception {
        // A level is sent with PUT: unless it's allowed here, the browser refuses to send it.
        mvc.perform(options("/api/children/1/levels/twins")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "PUT")
                        .header("Access-Control-Request-Headers", "Authorization, Content-Type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }
}
