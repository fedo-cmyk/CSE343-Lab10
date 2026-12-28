const request = require("supertest");
const app = require("./app");

test("GET /api/health returns ok", async () => {
  const res = await request(app).get("/api/health");
  expect(res.statusCode).toBe(200);
  expect(res.body).toEqual({ status: "broken-on-purpose" });
});

test("POST /api/todos creates a todo and GET /api/todos lists it", async () => {
  const create = await request(app).post("/api/todos").send({ title: "Lab 10 test" });
  expect(create.statusCode).toBe(201);
  expect(create.body.title).toBe("Lab 10 test");

  const list = await request(app).get("/api/todos");
  expect(list.statusCode).toBe(200);
  expect(list.body.some((t) => t.title === "Lab 10 test")).toBe(true);
});

test("POST /api/todos without a title returns 400", async () => {
  const res = await request(app).post("/api/todos").send({});
  expect(res.statusCode).toBe(400);
});
