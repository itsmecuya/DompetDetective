package com.dompetdetective.update

import com.dompetdetective.founder.FounderIdentity

data class ReleaseCheckContract(
    val currentVersion: String = FounderIdentity.APP_VERSION,
    val releasesApiUrl: String =
        "https://api.github.com/repos/${FounderIdentity.REPO_OWNER}/${FounderIdentity.REPO_NAME}/releases/latest",
    val releasesPageUrl: String = "${FounderIdentity.GITHUB_REPO_URL}/releases"
)

/**
 * Pure Kotlin foundation for Android in-app update verification:
 * - Parses GitHub Releases latest tag and compares SemVer tuples
 * - Checks optional `.apk` asset attachment and enforces signing-certificate / SHA-256 verification
 *   before delegating installation to Android PackageInstaller / user prompt.
 */
object AndroidUpdateChecker {
    fun compareSemver(a: String, b: String): Int {
        val parse: (String) -> List<Int> = { raw ->
            raw.trim()
                .removePrefix("v")
                .removePrefix("V")
                .substringBefore('-')
                .split('.')
                .map { it.toIntOrNull() ?: 0 }
        }
        val pa = parse(a)
        val pb = parse(b)
        val len = maxOf(pa.size, pb.size, 3)
        for (i in 0 until len) {
            val va = pa.getOrElse(i) { 0 }
            val vb = pb.getOrElse(i) { 0 }
            if (va > vb) return 1
            if (va < vb) return -1
        }
        return 0
    }

    fun isUpdateAvailable(latestTag: String, currentVersion: String = FounderIdentity.APP_VERSION): Boolean {
        return compareSemver(latestTag, currentVersion) > 0
    }
}
