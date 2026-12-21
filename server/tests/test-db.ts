/**
 * 테스트가 쓰는 DB 주소. 셸에 남아 있는 DATABASE_URL 등은 일부러 무시하고 TEST_DATABASE_URL만 봅니다.
 * 테스트는 데이터를 지우므로, DB 이름이 _test로 끝나지 않으면 실행 자체를 거부합니다.
 */
export function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL ?? "postgresql://letsmeet:letsmeet@localhost:5433/letsmeet_test";
  const dbName = new URL(url).pathname.slice(1);
  if (!dbName.endsWith("_test")) {
    throw new Error(`테스트 DB 이름은 _test로 끝나야 합니다 (현재: ${dbName})`);
  }
  return url;
}
