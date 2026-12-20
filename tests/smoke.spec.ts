import { test, expect } from "@playwright/test";
test("manual duplication, unfinished drafts and resetting an invalid input", async ({
	page,
}) => {
	await page.addInitScript(() => {
		localStorage.setItem("history", "[null]");
		localStorage.setItem("marks", "[42]");
	});
	await page.goto("/");
	await page.getByRole("button", { name: "Duplicate workload" }).click();
	await expect(page.locator(".bill")).toContainText("$6,400");
	const requests = page.getByLabel("Requests / month");
	await requests.first().fill("");
	await page.reload();
	await expect(requests).toHaveCount(2);
	await expect(requests.first()).toHaveValue("");
	await page.getByRole("button", { name: "Remove workload" }).last().click();
	await requests.first().fill("1000000001");
	await page.getByRole("button", { name: "Reset workload" }).click();
	await page.getByText("Calculate savings").click();
	await expect(page.getByText("Your savings report")).toBeVisible();
});

test("local workflow", async ({ page, request }) => {
	const base = "/";
	await page.goto(base);
	await page.getByText("Workload 1").waitFor();
	await page.evaluate(() => document.fonts.ready);
	await page.screenshot({
		path: "test-results/screens/home.png",
		fullPage: true,
	});
	await expect(page.locator(".bill")).toContainText("$3,200");
	await page.getByLabel("Requests / month").fill("50000");
	await expect(page.locator(".bill")).toContainText("$1,600");
	await page.getByRole("button", { name: "Anthropic" }).click();
	await expect(page.locator("#pricing")).toContainText("Claude");
	await page.evaluate(() => window.scrollTo(0, 0));
	await page.getByText("Describe with AI").click();
	await page.screenshot({
		path: "test-results/screens/intake.png",
		fullPage: true,
	});
	await page.locator("textarea").fill("100 support calls");
	await page.getByText("Extract workloads").click();
	await expect(page.getByRole("status")).toContainText("offline");
	await page.getByRole("button", { name: "Load example", exact: true }).click();
	await page.reload();
	await page.getByText("Workload 2").waitFor();
	await page.getByText("Calculate savings").click();
	await page.getByText("Your savings report").waitFor();
	await page.screenshot({
		path: "test-results/screens/report.png",
		fullPage: true,
	});
	await page.getByText("6M", { exact: true }).click();
	await expect(page.locator(".readout")).toContainText("Month 6");
	await page.getByRole("button", { name: "Month 3", exact: true }).click();
	await expect(page.locator(".readout")).toContainText("Month 3");
	await expect(page.locator(".option")).toHaveCount(6);
	await page.pdf({ path: "test-results/report.pdf", format: "A4" });
	const url = page.url();
	expect(await (await request.get(url)).text()).toContain("og:image");
	expect((await request.get(`${url}/card.png`)).status()).toBe(200);
	await page.getByPlaceholder("you@company.com").fill("demo@example.com");
	await page.getByText("Save report", { exact: true }).click();
	await expect(page.getByRole("status")).toContainText("Saved");
	expect(
		await (await request.get(url.replace("/r/", "/api/reports/"))).text(),
	).not.toContain("demo@example.com");
	await page.setViewportSize({ width: 375, height: 812 });
	for (const path of [url, base]) {
		await page.goto(path);
		await page.locator("h1").waitFor();
		await page.screenshot({
			path:
				path === url
					? "test-results/screens/mobile-report.png"
					: "test-results/screens/mobile.png",
			fullPage: true,
		});
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
		).toBe(375);
	}
});
test("CSV and AI review survive reload before pricing", async ({ page }) => {
	await page.goto("/");
	await page.getByText("Import CSV").click();
	await page
		.getByLabel("Monthly usage CSV")
		.setInputFiles("client/public/example-usage.csv");
	await page.getByText("Workload 2").waitFor();
	await expect(page.locator(".bill")).toHaveCount(0);
	await page.route("**/api/intake", (route) =>
		route.fulfill({
			json: {
				workloads: [
					{
						model: "GPT-6 Luna",
						input: 200,
						output: 100,
						requests: 10000,
						prefix: 0,
						batch: 0,
						quality: "Good enough is fine",
						task: "Chat",
						offPeak: false,
						inferred: ["input"],
					},
				],
			},
		}),
	);
	await page.getByText("Describe with AI").click();
	await page.locator("textarea").fill("Ten thousand chats");
	await page.getByText("Extract workloads").click();
	await page
		.getByText("Review the inferred values before calculating.")
		.waitFor();
	await page.reload();
	await expect(page.getByText("Inferred", { exact: true })).toHaveCount(1);
	await expect(page.locator(".bill")).toHaveCount(0);
	await page.getByLabel(/Avg. input tokens/).fill("300");
	await page.getByText("Calculate savings").click();
	await expect(page.getByText("Your savings report")).toBeVisible();
});
